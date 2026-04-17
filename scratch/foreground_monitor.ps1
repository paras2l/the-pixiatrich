Add-Type -TypeDefinition @"
using System;
using System.Runtime.InteropServices;
using System.Text;

public class Win32 {
    [DllImport("user32.dll")]
    public static extern IntPtr GetForegroundWindow();

    [DllImport("user32.dll")]
    public static extern int GetWindowText(IntPtr hWnd, StringBuilder lpString, int nMaxCount);

    [DllImport("user32.dll")]
    public static extern int GetWindowThreadProcessId(IntPtr hWnd, out int processId);
}
"@

$handle = [Win32]::GetForegroundWindow()
$pid = 0
[Win32]::GetWindowThreadProcessId($handle, [ref]$pid) | Out-Null
$process = Get-Process -Id $pid

$title = New-Object System.Text.StringBuilder 256
[Win32]::GetWindowText($handle, $title, 256) | Out-Null

Write-Output "PROCESS|$($process.Name)"
Write-Output "TITLE|$($title.ToString())"
