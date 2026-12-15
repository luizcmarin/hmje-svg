# Abre o SvgEngineDemo.exe, fotografa a janela (sem roubar o foco) e fecha.
# SvgEngineDemo.exe를 열어 창을 찍고(포커스를 빼앗지 않음) 닫습니다.
# Opens SvgEngineDemo.exe, captures its window (without stealing focus) and closes it.
#
# Uso / 사용법 / Usage:  .\screenshot.ps1 -Saida ..\docs\gallery.png [-Espera 4] [-Tema escuro]

param(
  [string]$Saida = (Join-Path $PSScriptRoot '..\docs\gallery.png'),
  [int]$Espera = 4,
  [string]$Exe = (Join-Path $PSScriptRoot '..\dist\SvgEngineDemo.exe'),
  [string]$Argumentos = ''
)

$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Drawing
Add-Type @'
using System;
using System.Runtime.InteropServices;
public static class Janela {
  [DllImport("user32.dll")] public static extern bool SetProcessDPIAware();
  [DllImport("user32.dll")] public static extern bool PrintWindow(IntPtr h, IntPtr dc, uint flags);
  [DllImport("user32.dll")] public static extern bool ShowWindow(IntPtr h, int cmd);
  [DllImport("user32.dll")] public static extern bool GetWindowRect(IntPtr h, out RECT r);
  [StructLayout(LayoutKind.Sequential)] public struct RECT { public int L, T, R, B; }
}
'@

[void][Janela]::SetProcessDPIAware()
if ($Argumentos) { $p = Start-Process -FilePath $Exe -ArgumentList $Argumentos -PassThru -WindowStyle Normal }
else { $p = Start-Process -FilePath $Exe -PassThru -WindowStyle Normal }
try {
  $fim = (Get-Date).AddSeconds(20)
  while ($p.MainWindowHandle -eq 0 -and (Get-Date) -lt $fim) { Start-Sleep -Milliseconds 200; $p.Refresh() }
  if ($p.MainWindowHandle -eq 0) { throw 'janela nao apareceu / 창이 나타나지 않음 / no window' }
  Start-Sleep -Seconds $Espera
  $h = $p.MainWindowHandle
  [void][Janela]::ShowWindow($h, 4)
  $r = New-Object Janela+RECT
  [void][Janela]::GetWindowRect($h, [ref]$r)
  $bmp = New-Object System.Drawing.Bitmap ($r.R - $r.L), ($r.B - $r.T)
  $g = [System.Drawing.Graphics]::FromImage($bmp)
  $dc = $g.GetHdc()
  [void][Janela]::PrintWindow($h, $dc, 2)
  $g.ReleaseHdc($dc); $g.Dispose()
  New-Item -ItemType Directory -Force (Split-Path $Saida) | Out-Null
  $bmp.Save($Saida, [System.Drawing.Imaging.ImageFormat]::Png); $bmp.Dispose()
  Write-Host "foto: $Saida"
} finally {
  if (-not $p.HasExited) { Stop-Process -Id $p.Id -Force }
}
