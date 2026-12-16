# Mostra os erros de compilação que o hmjec do Windows esconde.
# Windows의 hmjec가 숨기는 컴파일 오류를 보여 줍니다.
#
# No Windows (beta 3), quando o front-end acha um erro, o hmjec só diz
# "HMJE-E0001: 프로젝트 컴파일 실패" e engole a mensagem. Este script refaz o mesmo
# trabalho e chama o frontend.exe direto, com o mapa de módulos que o hmjec gerou.
# beta 3의 Windows hmjec는 프런트엔드 오류 내용을 출력하지 않습니다. 이 스크립트는
# hmjec가 만든 module map으로 frontend.exe를 직접 불러 진단을 보여 줍니다.
#
# Uso / 사용법 / Usage:  .\show-errors.ps1 [SvgEngineDemo | SvgToPng]

param([string]$Artefato = 'SvgEngineDemo')

$ErrorActionPreference = 'Continue'
$projeto = Split-Path $PSScriptRoot
$raiz = (Resolve-Path "$env:LOCALAPPDATA\hmje\toolchains\*-public\lib\hmje" | Select-Object -First 1).Path
$frontend = Join-Path $raiz 'libexec\bin\frontend.exe'
$base = Join-Path $raiz ('compiler\Sources\' + [regex]::Unescape('준비') + '\' + [regex]::Unescape('기본동적배열') + '.hmje')
if (-not $env:HMJE_WINDOWS_CLANG) { $env:HMJE_WINDOWS_CLANG = [Environment]::GetEnvironmentVariable('HMJE_WINDOWS_CLANG', 'User') }

$env:HMJE_KEEP_TEMP = '1'
$temporario = Join-Path ([IO.Path]::GetTempPath()) 'svgengine-verificar'
New-Item -ItemType Directory -Force $temporario | Out-Null
$saida = & "$env:LOCALAPPDATA\hmje\bin\hmjec.exe" --project $projeto --artifact $Artefato --target windows-exe -o (Join-Path $temporario 'x.exe') 2>&1 | ForEach-Object { "$_" }
$codigo = $LASTEXITCODE
Remove-Item Env:\HMJE_KEEP_TEMP
$pasta = ($saida | Select-String 'HMJE_KEEP_TEMP=1: (.+)$' | ForEach-Object { $_.Matches[0].Groups[1].Value } | Select-Object -First 1)
if ($codigo -eq 0) { Write-Host 'sem erros / 오류 없음'; if ($pasta) { Remove-Item -Recurse -Force $pasta -ErrorAction SilentlyContinue }; exit 0 }
if (-not $pasta -or -not (Test-Path "$pasta/modules.tsv")) { $saida; exit $codigo }

# O front-end precisa de TMPDIR no Windows (sem ele usa /tmp e falha).
# 프런트엔드는 Windows에서 TMPDIR이 필요합니다(없으면 /tmp를 써서 실패).
$env:TMPDIR = ($temporario -replace '\\', '/')
& $frontend "$pasta/entry.hmje" (Join-Path $raiz 'library') windows $base (Join-Path $temporario 'x.hmir') --module-map "$pasta/modules.tsv" 2>&1 | ForEach-Object { "$_" }
# O front-end passou: o erro está no back-end. / 프런트엔드는 통과: 백엔드 오류입니다.
if ($LASTEXITCODE -eq 0) {
  & (Join-Path $raiz 'libexec\bin\backend.exe') (Join-Path $temporario 'x.hmir') (Join-Path $temporario 'x.ll') 2>&1 | ForEach-Object { "$_" }
}
Remove-Item -Recurse -Force $pasta -ErrorAction SilentlyContinue
exit 1
