# Run on a clean Windows runner after npm run dist:win.
$ErrorActionPreference = 'Stop'
$release = Join-Path $PSScriptRoot '../src-tauri/target/x86_64-pc-windows-msvc/release'
$exe = Join-Path $release 'alisa-diaries.exe'
$first = Start-Process $exe -PassThru
try {
    $deadline = (Get-Date).AddSeconds(60)
    do {
        Start-Sleep -Milliseconds 250
        $first.Refresh()
        if ($first.HasExited) { throw "Application exited on startup ($($first.ExitCode))" }
        if ((Get-Date) -gt $deadline) { throw 'No visible window after the scene_ready handshake' }
    } until ($first.MainWindowHandle -ne 0 -and $first.MainWindowTitle -eq 'Дневники Алисы')
    $second = Start-Process $exe -PassThru
    try {
        if (!$second.WaitForExit(15000) -or $second.ExitCode -ne 0) { throw 'Second instance did not exit cleanly' }
    } finally {
        if (!$second.HasExited) { $second.Kill() }
    }
    $first.Refresh()
    if ($first.HasExited -or !$first.CloseMainWindow() -or !$first.WaitForExit(15000)) { throw 'Main window did not close normally' }
} finally {
    if (!$first.HasExited) { $first.Kill() }
}

$out = Join-Path $PSScriptRoot '../dist/windows'
New-Item $out -ItemType Directory -Force | Out-Null
$version = (Get-Content (Join-Path $PSScriptRoot '../src-tauri/tauri.conf.json') -Raw | ConvertFrom-Json).version
$hashes = foreach ($type in 'nsis','msi') {
    $ext = if ($type -eq 'nsis') { 'exe' } else { 'msi' }
    $magic = if ($type -eq 'nsis') { '4D-5A' } else { 'D0-CF-11-E0-A1-B1-1A-E1' }
    $files = @(Get-ChildItem "$release/bundle/$type/*.$ext" -File)
    if ($files.Count -ne 1 -or $files[0].Length -lt 1024) { throw "Missing or ambiguous $type installer" }
    $header = Get-Content $files[0].FullName -AsByteStream -TotalCount 8
    if (![BitConverter]::ToString($header).StartsWith($magic)) { throw "Invalid $type file header" }
    $name = "AlisaDiaries-$version-Windows-x64.$ext"
    $dest = Join-Path $out $name
    Copy-Item $files[0].FullName $dest
    "$((Get-FileHash $dest -Algorithm SHA256).Hash)  $name"
}
$hashes | Set-Content (Join-Path $out 'SHA256SUMS.txt') -Encoding ascii
