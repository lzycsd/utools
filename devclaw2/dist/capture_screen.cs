using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Drawing;
using System.Drawing.Imaging;
using System.IO;
using System.Runtime.InteropServices;
using System.Text;

public static class DevClawScreenCapture
{
    [StructLayout(LayoutKind.Sequential)]
    public struct RECT { public int Left; public int Top; public int Right; public int Bottom; }

    [StructLayout(LayoutKind.Sequential, CharSet = CharSet.Auto)]
    public struct MONITORINFOEX
    {
        public int cbSize;
        public RECT rcMonitor;
        public RECT rcWork;
        public uint dwFlags;
        [MarshalAs(UnmanagedType.ByValTStr, SizeConst = 32)]
        public string szDevice;
    }

    public delegate bool MonitorEnumProc(IntPtr hMonitor, IntPtr hdcMonitor, ref RECT lprcMonitor, IntPtr dwData);
    public delegate bool EnumWindowsProc(IntPtr hWnd, IntPtr lParam);

    public class MonitorItem
    {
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

    public static void EnableDpiAwareness()
    {
        try
        {
            // DPI_AWARENESS_CONTEXT_PER_MONITOR_AWARE_V2 = -4
            if (SetProcessDpiAwarenessContext(new IntPtr(-4))) return;
        }
        catch (Exception) { }
        try { SetProcessDPIAware(); } catch (Exception) { }
    }

    public static List<IntPtr> FindPluginWindows(string titlePart, string processPart, bool wantVisible)
    {
        var result = new List<IntPtr>();
        if (string.IsNullOrEmpty(titlePart)) return result;
        EnumWindows(delegate(IntPtr hWnd, IntPtr lParam)
        {
            if (wantVisible)
            {
                if (!IsWindowVisible(hWnd) || IsIconic(hWnd)) return true;
            }
            else
            {
                if (IsWindowVisible(hWnd)) return true;
            }
            int len = GetWindowTextLength(hWnd);
            if (len <= 0) return true;
            var sb = new StringBuilder(len + 2);
            GetWindowText(hWnd, sb, sb.Capacity);
            string title = sb.ToString();
            if (!string.Equals(title, titlePart, StringComparison.OrdinalIgnoreCase)) return true;
            if (!string.IsNullOrEmpty(processPart))
            {
                try
                {
                    uint pid;
                    GetWindowThreadProcessId(hWnd, out pid);
                    if (pid == 0) return true;
                    string procName = Process.GetProcessById((int)pid).ProcessName;
                    if (procName == null || procName.IndexOf(processPart, StringComparison.OrdinalIgnoreCase) < 0) return true;
                }
                catch (Exception)
                {
                    return true;
                }
            }
            result.Add(hWnd);
            return true;
        }, IntPtr.Zero);
        return result;
    }

    public static int HideWindowsCore(string titlePart, string processPart)
    {
        var wins = FindPluginWindows(titlePart, processPart, true);
        int count = 0;
        foreach (var h in wins)
        {
            if (ShowWindow(h, 0)) count++;
        }
        return count;
    }

    public static int HideWindows(string titlePart, string processPart, int sleepAfterMs)
    {
        int count = HideWindowsCore(titlePart, processPart);
        if (count > 0 && sleepAfterMs > 0) System.Threading.Thread.Sleep(sleepAfterMs);
        return count;
    }

    public static int RestoreWindows(string titlePart, string processPart)
    {
        var wins = FindPluginWindows(titlePart, processPart, false);
        int count = 0;
        foreach (var h in wins)
        {
            ShowWindow(h, 5);
            try { SetForegroundWindow(h); } catch (Exception) { }
            count++;
        }
        return count;
    }

    public static string CaptureAll(string outDir)
    {
        EnableDpiAwareness();
        Directory.CreateDirectory(outDir);
        var list = new List<MonitorItem>();
        int index = 0;
        EnumDisplayMonitors(IntPtr.Zero, IntPtr.Zero, delegate(IntPtr hMonitor, IntPtr hdc, ref RECT rect, IntPtr data)
        {
            var info = new MONITORINFOEX();
            info.cbSize = Marshal.SizeOf(typeof(MONITORINFOEX));
            string device = "";
            bool primary = false;
            RECT mr = rect;
            try
            {
                if (GetMonitorInfo(hMonitor, ref info))
                {
                    mr = info.rcMonitor;
                    device = info.szDevice == null ? "" : info.szDevice;
                    primary = (info.dwFlags & 1) != 0;
                }
            }
            catch (Exception) { }
            int w = mr.Right - mr.Left;
            int h = mr.Bottom - mr.Top;
            string file = Path.Combine(outDir, "monitor_" + index + ".png");
            if (w > 0 && h > 0)
            {
                using (var bmp = new Bitmap(w, h, PixelFormat.Format32bppArgb))
                {
                    using (var g = Graphics.FromImage(bmp))
                    {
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
        for (int i = 0; i < list.Count; i++)
        {
            if (i > 0) sb.Append(",");
            var m = list[i];
            sb.Append("{\"file\":\"" + m.File.Replace("\\", "\\\\") + "\",\"x\":" + m.X + ",\"y\":" + m.Y + ",\"width\":" + m.Width + ",\"height\":" + m.Height + ",\"device\":\"" + m.Device.Replace("\\", "\\\\") + "\",\"primary\":" + (m.Primary ? "true" : "false") + "}");
        }
        sb.Append("]");
        return sb.ToString();
    }

    public static string CaptureCommand(string outDir, string hideTitle, string processName, int sleepMs)
    {
        int hidden = 0;
        if (!string.IsNullOrEmpty(hideTitle))
        {
            hidden = HideWindowsCore(hideTitle, processName);
        }
        if (sleepMs > 0) System.Threading.Thread.Sleep(sleepMs);
        string monitors = CaptureAll(outDir);
        return "{\"hidden\":" + hidden + ",\"monitors\":" + monitors + "}";
    }

    private static string HandleCommand(string[] args)
    {
        if (args.Length < 1) return "{\"error\":\"empty command\"}";
        string mode = args[0].ToLowerInvariant();
        if (mode == "ping") return "{\"pong\":true}";
        if (mode == "capture")
        {
            string outDir = args.Length > 1 ? args[1] : Path.Combine(Path.GetTempPath(), "devclaw-capture");
            string hideTitle = args.Length > 2 && args[2] != "-" ? args[2] : "";
            string processName = args.Length > 3 && args[3] != "-" ? args[3] : "";
            int sleepMs = 0;
            if (args.Length > 4) { try { sleepMs = int.Parse(args[4]); } catch (Exception) { sleepMs = 0; } }
            return CaptureCommand(outDir, hideTitle, processName, sleepMs);
        }
        if (mode == "hide")
        {
            string title = args.Length > 1 ? args[1] : "";
            string process = args.Length > 2 ? args[2] : "";
            int sleepMs = 100;
            if (args.Length > 3) { try { sleepMs = int.Parse(args[3]); } catch (Exception) { sleepMs = 100; } }
            int hidden = HideWindows(title, process, sleepMs);
            return "{\"hidden\":" + hidden + "}";
        }
        if (mode == "restore")
        {
            string title = args.Length > 1 ? args[1] : "";
            string process = args.Length > 2 ? args[2] : "";
            int restored = RestoreWindows(title, process);
            return "{\"restored\":" + restored + "}";
        }
        return "{\"error\":\"unknown mode\"}";
    }

    public static int Main(string[] args)
    {
        try
        {
            Console.OutputEncoding = Encoding.UTF8;
            try { Console.InputEncoding = Encoding.UTF8; } catch (Exception) { }
            string mode = args.Length > 0 ? args[0].ToLowerInvariant() : "capture";
            if (mode == "serve")
            {
                string line;
                while ((line = Console.In.ReadLine()) != null)
                {
                    string id = "";
                    string body = line;
                    int tab = line.IndexOf('\t');
                    if (tab != -1)
                    {
                        id = line.Substring(0, tab);
                        body = line.Substring(tab + 1);
                    }
                    string response;
                    try
                    {
                        response = HandleCommand(body.Split('\t'));
                    }
                    catch (Exception ex)
                    {
                        response = "{\"error\":\"" + ex.Message.Replace("\\", "\\\\").Replace("\"", "\\\"").Replace("\r", " ").Replace("\n", " ") + "\"}";
                    }
                    Console.WriteLine(id + "\t" + response);
                    Console.Out.Flush();
                }
                return 0;
            }
            if (mode == "capture" || mode == "hide" || mode == "restore")
            {
                Console.Write(HandleCommand(args));
                return 0;
            }
            if (args.Length > 0 && !string.IsNullOrEmpty(args[0]))
            {
                Console.Write(HandleCommand(args));
                return 0;
            }
            Console.Write(CaptureCommand(Path.Combine(Path.GetTempPath(), "devclaw-capture"), "", "", 0));
            return 0;
        }
        catch (Exception ex)
        {
            Console.Error.Write(ex.ToString());
            return 1;
        }
    }
}
