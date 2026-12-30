/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * SPINAL-004: Read-only Win32 OS Foreground Window Adapter (user32.dll).
 * Obtains the REAL foreground window handle (HWND), PID, and title directly
 * from the Windows compositor — never from caller-supplied HTTP fields.
 */

import {execFileSync} from 'node:child_process';

export interface OsWindowIdentity {
  readonly platform: 'win32';
  readonly hwnd: string;
  readonly pid: number;
  readonly title: string;
  readonly windowIdentity: string;
  readonly observedAtUtc: string;
}

const PS_SCRIPT = `
Add-Type -TypeDefinition @"
using System;
using System.Runtime.InteropServices;
using System.Text;
public static class VeklomWin32 {
  [DllImport("user32.dll")] public static extern IntPtr GetForegroundWindow();
  [DllImport("user32.dll")] public static extern int GetWindowText(IntPtr hWnd, StringBuilder text, int count);
  [DllImport("user32.dll")] public static extern uint GetWindowThreadProcessId(IntPtr hWnd, out uint pid);
}
"@
$hwnd = [VeklomWin32]::GetForegroundWindow()
$sb = New-Object System.Text.StringBuilder 256
[void][VeklomWin32]::GetWindowText($hwnd, $sb, 256)
[uint32]$wpid = 0
[void][VeklomWin32]::GetWindowThreadProcessId($hwnd, [ref]$wpid)
@{
  hwnd = ("0x{0:X}" -f $hwnd.ToInt64())
  pid = [int]$wpid
  title = $sb.ToString()
} | ConvertTo-Json -Compress
`;

export function readLiveOsForegroundWindow(): OsWindowIdentity | null {
  if (process.platform !== 'win32') {
    return null;
  }
  try {
    const out = execFileSync(
      'powershell.exe',
      ['-NoProfile', '-NonInteractive', '-Command', PS_SCRIPT],
      {encoding: 'utf8', timeout: 8000, windowsHide: true}
    ).trim();
    const parsed = JSON.parse(out) as {hwnd: string; pid: number; title: string};
    const windowIdentity = `win32:${parsed.hwnd}:pid=${parsed.pid}`;
    return {
      platform: 'win32',
      hwnd: parsed.hwnd,
      pid: parsed.pid,
      title: parsed.title,
      windowIdentity,
      observedAtUtc: new Date().toISOString(),
    };
  } catch {
    return null;
  }
}
