# Run on a clean Windows runner after npm run dist:win.
$ErrorActionPreference = 'Stop'
$release = Join-Path $PSScriptRoot '../src-tauri/target/x86_64-pc-windows-msvc/release'
$exe = Join-Path $release 'alisa-diaries.exe'
Add-Type -Name Window -Namespace GameSmoke -MemberDefinition @'
[System.Runtime.InteropServices.DllImport("user32.dll")]
public static extern bool ShowWindowAsync(System.IntPtr hwnd, int cmd);
[System.Runtime.InteropServices.DllImport("user32.dll")]
public static extern bool IsIconic(System.IntPtr hwnd);
[System.Runtime.InteropServices.StructLayout(System.Runtime.InteropServices.LayoutKind.Sequential)]
private struct Rect { public int Left, Top, Right, Bottom; }
[System.Runtime.InteropServices.DllImport("user32.dll")]
private static extern bool GetWindowRect(System.IntPtr hwnd, out Rect bounds);
[System.Runtime.InteropServices.DllImport("user32.dll")]
public static extern bool MoveWindow(System.IntPtr hwnd, int x, int y, int w, int h, bool repaint);
public static int[] Bounds(System.IntPtr hwnd) {
    Rect b;
    if (!GetWindowRect(hwnd, out b)) throw new System.Exception("Cannot read game window bounds");
    return new int[] { b.Left, b.Top, b.Right-b.Left, b.Bottom-b.Top };
}
'@
function Wait-GameWindowState([IntPtr] $Handle, [bool] $Minimized) {
    $limit = (Get-Date).AddSeconds(10)
    while ([GameSmoke.Window]::IsIconic($Handle) -ne $Minimized) {
        if ((Get-Date) -gt $limit) { throw "Window did not reach minimized=$Minimized" }
        Start-Sleep -Milliseconds 100
    }
}
function Wait-GameWindow([System.Diagnostics.Process] $Game) {
    $deadline = (Get-Date).AddSeconds(60)
    do {
        Start-Sleep -Milliseconds 250
        $Game.Refresh()
        if ($Game.HasExited) { throw "Application exited on startup ($($Game.ExitCode))" }
        if ((Get-Date) -gt $deadline) { throw 'No visible window after the scene_ready handshake' }
    } until ($Game.MainWindowHandle -ne 0 -and $Game.MainWindowTitle -eq 'Дневники Алисы')
    return $Game.MainWindowHandle
}
function Close-GameWindow([System.Diagnostics.Process] $Game) {
    if ($Game.HasExited -or !$Game.CloseMainWindow() -or !$Game.WaitForExit(15000) -or $Game.ExitCode -ne 0) {
        throw 'Main window did not close normally'
    }
}
$first = Start-Process $exe -PassThru
try {
    $handle = Wait-GameWindow $first
    [void][GameSmoke.Window]::ShowWindowAsync($handle, 6) # SW_MINIMIZE
    Wait-GameWindowState $handle $true
    $second = Start-Process $exe -PassThru
    try {
        if (!$second.WaitForExit(15000) -or $second.ExitCode -ne 0) { throw 'Second instance did not exit cleanly' }
    } finally {
        if (!$second.HasExited) { $second.Kill() }
    }
    Wait-GameWindowState $handle $false
    $first.Refresh()
    if ($first.MainWindowHandle -ne $handle) { throw 'Original main window was replaced' }
    Write-Host 'PASS scene_ready, minimized window restored by second launch'
    # Stay inside the current work area, then compare actual OS bounds across a cold start.
    $x, $y, $width, $height = [GameSmoke.Window]::Bounds($handle)
    $dx = if ($width -gt 900) { 32 } else { 0 }
    $dy = if ($height -gt 660) { 16 } else { 0 }
    if (![GameSmoke.Window]::MoveWindow($handle, $x+$dx, $y+$dy, $width-2*$dx, $height-2*$dy, $true)) {
        throw 'Unable to resize game window'
    }
    $saved = [GameSmoke.Window]::Bounds($handle)
    Close-GameWindow $first
} finally {
    if (!$first.HasExited) { $first.Kill() }
}
$reopened = Start-Process $exe -PassThru
try {
    $restored = [GameSmoke.Window]::Bounds((Wait-GameWindow $reopened))
    for ($i=0; $i -lt 4; $i++) {
        if ([Math]::Abs($saved[$i] - $restored[$i]) -gt 1) {
            throw "Geometry changed on restart ($saved to $restored)"
        }
    }
    Write-Host "PASS window bounds preserved on restart ($restored)"
    Close-GameWindow $reopened
} finally {
    if (!$reopened.HasExited) { $reopened.Kill() }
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
