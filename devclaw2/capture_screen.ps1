param(
  [string]$Mode = 'capture',
  [string]$OutputDir = '',
  [string]$HideTitle = '',
  [string]$ProcessName = ''
)
$ErrorActionPreference = 'Stop'
$code = @"
using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Drawing;
using System.Drawing.Imaging;
using System.Runtime.InteropServices;
using System.Text;

public static class DevClawScreenCapture {
    [StructLayout(LayoutKind.Sequential)]
    public struct RECT { public int Left; public int Top; public int Right; public int Bottom; }

    [StructLayout(LayoutKind.Sequential, CharSet = CharSet.Auto)]
    public struct MONITORINFOEX {
        public int cbSize;
        public RECT rcMonitor;
        public RECT rcWork;
        public uint dwFlags;
        [MarshalAs(UnmanagedType.ByValTStr, SizeConst = 32)]
        public string szDevice;
    }

    public delegate bool MonitorEnumProc(IntPtr hMonitor, IntPtr hdcMonitor, ref RECT lprcMonitor, IntPtr dwData);
    public delegate bool EnumWindowsProc(IntPtr hWnd, IntPtr lParam);

    public class MonitorItem {
        public string File;
        public int X;
        public int Y;
        public int Width;
        public int Height;
        public string Device;
        public bool Primary;
    }

    [DllImport("user32.dll")]
    public static extern bool SetProcessDpiAwarenessContext(IntPtr value);
    [DllImport("user32.dll")]
    public static extern bool SetProcessDPIAware();
    [DllImport("user32.dll")]
    public static extern bool EnumDisplayMonitors(IntPtr hdc, IntPtr lprcClip, MonitorEnumProc lpfnEnum, IntPtr dwData);
    [DllImport("user32.dll", CharSet = CharSet.Auto)]
    public static extern bool GetMonitorInfo(IntPtr hMonitor, ref MONITORINFOEX lpmi);
    [DllImport("user32.dll")]
    public static extern bool EnumWindows(EnumWindowsProc lpEnumFunc, IntPtr lParam);
    [DllImport("user32.dll")]
    public static extern bool IsWindowVisible(IntPtr hWnd);
    [DllImport("user32.dll")]
    public static extern bool IsIconic(IntPtr hWnd);
    [DllImport("user32.dll", CharSet = CharSet.Unicode)]
    public static extern int GetWindowTextLength(IntPtr hWnd);
    [DllImport("user32.dll", CharSet = CharSet.Unicode)]
    public static extern int GetWindowText(IntPtr hWnd, StringBuilder lpString, int nMaxCount);
    [DllImport("user32.dll")]
    public static extern uint GetWindowThreadProcessId(IntPtr hWnd, out uint lpdwProcessId);
    [DllImport("user32.dll")]
    public static extern bool ShowWindow(IntPtr hWnd, int nCmdShow);
    [DllImport("user32.dll")]
    public static extern bool SetForegroundWindow(IntPtr hWnd);

    public static void EnableDpiAwareness() {
        try {
            if (SetProcessDpiAwarenessContext(new IntPtr(-4))) return;
        } catch (Exception) {}
        try { SetProcessDPIAware(); } catch (Exception) {}
    }

    public static List<IntPtr> FindPluginWindows(string titlePart, string processPart, bool wantVisible) {
        var result = new List<IntPtr>();
        if (string.IsNullOrEmpty(titlePart)) return result;
        EnumWindows(delegate(IntPtr hWnd, IntPtr lParam) {
            if (wantVisible) {
                if (!IsWindowVisible(hWnd) || IsIconic(hWnd)) return true;
            } else {
                if (IsWindowVisible(hWnd)) return true;
            }
            int len = GetWindowTextLength(hWnd);
            if (len <= 0) return true;
            var sb = new StringBuilder(len + 2);
            GetWindowText(hWnd, sb, sb.Capacity);
            string title = sb.ToString();
            if (!string.Equals(title, titlePart, StringComparison.OrdinalIgnoreCase)) return true;
            if (!string.IsNullOrEmpty(processPart)) {
                try {
                    uint pid;
                    GetWindowThreadProcessId(hWnd, out pid);
                    if (pid == 0) return true;
                    string procName = Process.GetProcessById((int)pid).ProcessName;
                    if (procName == null || procName.IndexOf(processPart, StringComparison.OrdinalIgnoreCase) < 0) return true;
                } catch (Exception) {
                    return true;
                }
            }
            result.Add(hWnd);
            return true;
        }, IntPtr.Zero);
        return result;
    }

    public static int HideWindows(string titlePart, string processPart) {
        var wins = FindPluginWindows(titlePart, processPart, true);
        int count = 0;
        foreach (var h in wins) {
            if (ShowWindow(h, 0)) count++;
        }
        if (count > 0) System.Threading.Thread.Sleep(120);
        return count;
    }

    public static int RestoreWindows(string titlePart, string processPart) {
        var wins = FindPluginWindows(titlePart, processPart, false);
        int count = 0;
        foreach (var h in wins) {
            ShowWindow(h, 5);
            try { SetForegroundWindow(h); } catch (Exception) {}
            count++;
        }
        return count;
    }

    public static string CaptureAll(string outDir) {
        EnableDpiAwareness();
        System.IO.Directory.CreateDirectory(outDir);
        var list = new List<MonitorItem>();
        int index = 0;
        EnumDisplayMonitors(IntPtr.Zero, IntPtr.Zero, delegate(IntPtr hMonitor, IntPtr hdc, ref RECT rect, IntPtr data) {
            var info = new MONITORINFOEX();
            info.cbSize = Marshal.SizeOf(typeof(MONITORINFOEX));
            string device = "";
            bool primary = false;
            RECT mr = rect;
            try {
                if (GetMonitorInfo(hMonitor, ref info)) {
                    mr = info.rcMonitor;
                    device = info.szDevice == null ? "" : info.szDevice;
                    primary = (info.dwFlags & 1) != 0;
                }
            } catch (Exception) {}
            int w = mr.Right - mr.Left;
            int h = mr.Bottom - mr.Top;
            string file = System.IO.Path.Combine(outDir, "monitor_" + index + ".png");
            if (w > 0 && h > 0) {
                using (var bmp = new Bitmap(w, h, PixelFormat.Format32bppArgb)) {
                    using (var g = Graphics.FromImage(bmp)) {
                        g.CopyFromScreen(mr.Left, mr.Top, 0, 0, new Size(w, h), CopyPixelOperation.SourceCopy);
                    }
                    bmp.Save(file, ImageFormat.Png);
                }
            }
            var item = new MonitorItem();
            item.File = file;
            item.X = mr.Left;
            item.Y = mr.Top;
            item.Width = w;
            item.Height = h;
            item.Device = device;
            item.Primary = primary;
            list.Add(item);
            index++;
            return true;
        }, IntPtr.Zero);
        var sb = new StringBuilder();
        sb.Append("[");
        for (int i = 0; i < list.Count; i++) {
            if (i > 0) sb.Append(",");
            var m = list[i];
            sb.Append("{\"file\":\"" + m.File.Replace("\\", "\\\\") + "\",\"x\":" + m.X + ",\"y\":" + m.Y + ",\"width\":" + m.Width + ",\"height\":" + m.Height + ",\"device\":\"" + m.Device.Replace("\\", "\\\\") + "\",\"primary\":" + (m.Primary ? "true" : "false") + "}");
        }
        sb.Append("]");
        return sb.ToString();
    }
}
"@
Add-Type -TypeDefinition $code -ReferencedAssemblies System.Drawing
if ($Mode -eq 'hide') {
  $n = [DevClawScreenCapture]::HideWindows($HideTitle, $ProcessName)
  Write-Output ('{"hidden":' + $n + '}')
} elseif ($Mode -eq 'restore') {
  $n = [DevClawScreenCapture]::RestoreWindows($HideTitle, $ProcessName)
  Write-Output ('{"restored":' + $n + '}')
} else {
  if (-not $OutputDir) { $OutputDir = Join-Path $env:TEMP 'devclaw-capture' }
  [DevClawScreenCapture]::CaptureAll($OutputDir)
}
