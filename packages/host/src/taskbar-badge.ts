/**
 * The Windows taskbar unread badge (D119): an overlay icon on the app's own
 * taskbar button, carrying how many sessions wait on the reader.
 *
 * The taskbar belongs to the shell, not to the page, so the browser half cannot
 * reach it and this module does the work. `ITaskbarList3::SetOverlayIcon` is a COM
 * interface with no Node binding, so a PowerShell worker is started on demand and
 * kept alive while a badge stands: it hosts the C# bridge, renders the glyph and
 * caches one icon handle per look. The worker exits on its own when the badge is
 * cleared and nothing follows, so an idle host runs no extra process.
 *
 * The worker never accepts a path, a window handle or a script fragment from the
 * browser: only a label this module formats, a fill from its own table and an
 * inset from the same table, all over stdin.
 */
import { spawn } from 'node:child_process'
import type { ChildProcess } from 'node:child_process'
import { join } from 'node:path'
import {
  TASKBAR_BADGE_BLUE,
  TASKBAR_BADGE_CLAY,
  TASKBAR_BADGE_COLORS,
  TASKBAR_BADGE_GREEN,
  TASKBAR_BADGE_INK,
  TASKBAR_BADGE_MEDIUM,
  TASKBAR_BADGE_RED,
  TASKBAR_BADGE_SIZES,
  TASKBAR_BADGE_VIOLET,
} from '@dsh-claude-style/contracts/prefs'

/** The highest count stored; the glyph shows `9+` above nine. */
export const TASKBAR_BADGE_MAX = 999

/** How long a cleared badge's worker stays alive for the next count, in milliseconds. */
const IDLE_SHUTDOWN_MS = 15_000

/** The canvas an icon is rendered on before Windows scales it into the overlay slot. */
const BADGE_CANVAS = 128
/** The icon handed to the shell; it downscales the 32 px copy into its slot. */
const BADGE_ICON = 32

/**
 * The fill behind each colour name. The names are the shared contract; the values
 * stay here because only this half renders them (D119). Each one keeps white ink
 * legible, and none of them can vanish into a dark taskbar.
 */
const BADGE_FILLS: Readonly<Record<string, string>> = {
  [TASKBAR_BADGE_CLAY]: '#D97757',
  [TASKBAR_BADGE_INK]: '#1C1D22',
  [TASKBAR_BADGE_BLUE]: '#2F6FEB',
  [TASKBAR_BADGE_GREEN]: '#2EA043',
  [TASKBAR_BADGE_RED]: '#D93025',
  [TASKBAR_BADGE_VIOLET]: '#8250DF',
}

/**
 * The inset each size leaves around the badge on the render canvas, so a larger
 * size covers more of the overlay slot. Windows fixes the slot itself; this is the
 * only axis a badge can grow along.
 */
const BADGE_INSETS: Readonly<Record<string, number>> = {
  small: 20,
  [TASKBAR_BADGE_MEDIUM]: 10,
  large: 3,
}

/** The glyph a count shows: nothing at zero, `9+` past nine, the digits between. */
export function badgeLabel(count: number): string {
  if (!Number.isInteger(count) || count < 0 || count > TASKBAR_BADGE_MAX) {
    throw new RangeError(`taskbar badge: the count ${count} is not an integer from 0 to ${TASKBAR_BADGE_MAX}`)
  }
  if (count === 0) return ''
  return count > 9 ? '9+' : String(count)
}

/** The fill a colour name draws; a name outside the table is a wiring mistake, not a reader's input. */
export function badgeFill(color: string): string {
  const fill = BADGE_FILLS[color]
  if (fill === undefined) throw new RangeError(`taskbar badge: the colour "${color}" is not one of ${TASKBAR_BADGE_COLORS.join(', ')}`)
  return fill
}

/** The inset a size name draws at; a name outside the table is a wiring mistake. */
export function badgeInset(size: string): number {
  const inset = BADGE_INSETS[size]
  if (inset === undefined) throw new RangeError(`taskbar badge: the size "${size}" is not one of ${TASKBAR_BADGE_SIZES.join(', ')}`)
  return inset
}

/**
 * Whether this host can badge the taskbar at all: the overlay API is Windows-only,
 * and the window to badge is an Electron window, so a plain Node host has none.
 */
export function taskbarBadgeSupported(
  platform = process.platform,
  versions: NodeJS.ProcessVersions = process.versions,
  env: NodeJS.ProcessEnv = process.env,
): boolean {
  return platform === 'win32' && Boolean((versions as { electron?: string }).electron) && Boolean(env.SystemRoot)
}

/**
 * The long-lived worker's script. It renders each look once, keeps the icon
 * handle, and answers `OK:<hwnd>`, `SKIP` (no window to badge) or `ERR:<code>`.
 *
 * The window is found by process id: the host's own process, then its parent,
 * because the desktop host runs the window in one of the two. A window the lookup
 * cannot prove belongs to either is left untouched.
 * @param pids - the candidate process ids, most likely first.
 */
function badgeWorkerScript(pids: readonly number[]): string {
  for (const pid of pids) {
    if (!Number.isSafeInteger(pid) || pid <= 0) throw new RangeError(`taskbar badge: ${pid} is not a process id`)
  }
  const list = pids.join(',')
  return `
$ErrorActionPreference = 'Stop'
$targetPids = @(${list})

Add-Type -ReferencedAssemblies System.Drawing -TypeDefinition @'
using System;
using System.Collections.Generic;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.Runtime.InteropServices;

[ComImport, Guid("ea1afb91-9e28-4b86-90e9-9e9f8a5eefaf"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
public interface ITaskbarList3 {
  [PreserveSig] int HrInit();
  [PreserveSig] int AddTab(IntPtr hwnd);
  [PreserveSig] int DeleteTab(IntPtr hwnd);
  [PreserveSig] int ActivateTab(IntPtr hwnd);
  [PreserveSig] int SetActiveAlt(IntPtr hwnd);
  [PreserveSig] int MarkFullscreenWindow(IntPtr hwnd, [MarshalAs(UnmanagedType.Bool)] bool fFullscreen);
  [PreserveSig] int SetProgressValue(IntPtr hwnd, ulong ullCompleted, ulong ullTotal);
  [PreserveSig] int SetProgressState(IntPtr hwnd, int tbpFlags);
  [PreserveSig] int RegisterTab(IntPtr hwndTab, IntPtr hwndMDI);
  [PreserveSig] int UnregisterTab(IntPtr hwndTab);
  [PreserveSig] int SetTabOrder(IntPtr hwndTab, IntPtr hwndInsertBefore);
  [PreserveSig] int SetTabActive(IntPtr hwndTab, IntPtr hwndMDI, uint dwReserved);
  [PreserveSig] int ThumbBarAddButtons(IntPtr hwnd, uint cButtons, IntPtr pButtons);
  [PreserveSig] int ThumbBarUpdateButtons(IntPtr hwnd, uint cButtons, IntPtr pButtons);
  [PreserveSig] int ThumbBarSetImageList(IntPtr hwnd, IntPtr himl);
  [PreserveSig] int SetOverlayIcon(IntPtr hwnd, IntPtr hIcon, [MarshalAs(UnmanagedType.LPWStr)] string pszDescription);
}

[ComImport, Guid("56fdf344-fd6d-11d0-958a-006097c9a090")]
public class TaskbarList {}

public sealed class TaskbarBadgeBridge : IDisposable {
  delegate bool EnumWindowsProc(IntPtr hwnd, IntPtr lParam);
  [DllImport("user32.dll")] static extern bool DestroyIcon(IntPtr hIcon);
  [DllImport("user32.dll")] static extern bool IsWindowVisible(IntPtr hwnd);
  [DllImport("user32.dll")] static extern bool EnumWindows(EnumWindowsProc cb, IntPtr lParam);
  [DllImport("user32.dll")] static extern uint GetWindowThreadProcessId(IntPtr hwnd, out uint pid);
  [DllImport("user32.dll")] static extern int GetWindowTextLengthW(IntPtr hwnd);
  [DllImport("user32.dll")] static extern IntPtr GetWindow(IntPtr hwnd, uint cmd);

  readonly uint[] _pids;
  readonly ITaskbarList3 _taskbar;
  readonly Dictionary<string, IntPtr> _cache = new Dictionary<string, IntPtr>(StringComparer.Ordinal);
  IntPtr _lastHwnd = IntPtr.Zero;

  public TaskbarBadgeBridge(uint[] pids) {
    _pids = pids;
    _taskbar = (ITaskbarList3)new TaskbarList();
    _taskbar.HrInit();
  }

  bool Owned(IntPtr hwnd) {
    uint owner;
    GetWindowThreadProcessId(hwnd, out owner);
    return Array.IndexOf(_pids, owner) >= 0;
  }

  /** The first visible, title-bearing, unowned-by-another-process window of a candidate pid. */
  public IntPtr FindWindow() {
    IntPtr titled = IntPtr.Zero;
    IntPtr untitled = IntPtr.Zero;
    EnumWindows((hwnd, lParam) => {
      if (!Owned(hwnd)) return true;
      if (!IsWindowVisible(hwnd)) return true;
      if (GetWindow(hwnd, 4 /* GW_OWNER */) != IntPtr.Zero) return true;
      if (GetWindowTextLengthW(hwnd) > 0) {
        titled = hwnd;
        return false;
      }
      if (untitled == IntPtr.Zero) untitled = hwnd;
      return true;
    }, IntPtr.Zero);
    return titled != IntPtr.Zero ? titled : untitled;
  }

  /**
   * One glyph: a filled disc inset by \`pad\` on the render canvas, a white ring on
   * its edge and the label centred inside. Drawn on the large canvas and
   * downsampled, so the ring and the ink stay crisp at the icon's own size.
   */
  public static Bitmap Render(string label, string fill, float pad) {
    using (var hiBmp = new Bitmap(${BADGE_CANVAS}, ${BADGE_CANVAS}, System.Drawing.Imaging.PixelFormat.Format32bppArgb))
    using (var g = Graphics.FromImage(hiBmp)) {
      g.SmoothingMode = SmoothingMode.HighQuality;
      g.CompositingQuality = CompositingQuality.HighQuality;
      g.PixelOffsetMode = PixelOffsetMode.HighQuality;
      g.Clear(Color.Transparent);

      float canvas = ${BADGE_CANVAS};
      float diam = canvas - pad * 2.0f;
      float center = canvas / 2.0f;
      float ringWidth = Math.Max(2.0f, diam * 0.043f);

      using (var brush = new SolidBrush(ColorTranslator.FromHtml(fill)))
      using (var ring = new Pen(Color.FromArgb(215, 255, 255, 255), ringWidth)) {
        g.FillEllipse(brush, pad, pad, diam, diam);
        float edge = ringWidth * 0.5f;
        g.DrawEllipse(ring, pad + edge, pad + edge, diam - ringWidth, diam - ringWidth);
      }

      float emSize = label.Length > 1 ? diam * 0.52f : diam * 0.69f;
      using (var family = new FontFamily("Segoe UI"))
      using (var path = new GraphicsPath())
      using (var sf = new StringFormat(StringFormat.GenericTypographic)) {
        sf.FormatFlags |= StringFormatFlags.NoWrap | StringFormatFlags.MeasureTrailingSpaces;
        path.AddString(label, family, (int)FontStyle.Bold, emSize, PointF.Empty, sf);
        var bounds = path.GetBounds();
        if (bounds.Width > 0 && bounds.Height > 0) {
          float maxW = diam * 0.72f;
          float maxH = diam * 0.64f;
          float scale = Math.Min(1.0f, Math.Min(maxW / bounds.Width, maxH / bounds.Height));
          float cx = bounds.Left + bounds.Width * 0.5f;
          float cy = bounds.Top + bounds.Height * 0.5f;
          // The digit one carries a left serif that shifts its ink bbox left.
          float opticalX = label == "1" ? -0.02f * diam : 0.0f;
          using (var m = new Matrix()) {
            m.Translate(center + opticalX - cx * scale, center - cy * scale);
            if (scale < 1.0f) m.Scale(scale, scale);
            path.Transform(m);
          }
          g.FillPath(Brushes.White, path);
        }
      }

      var outBmp = new Bitmap(${BADGE_ICON}, ${BADGE_ICON}, System.Drawing.Imaging.PixelFormat.Format32bppArgb);
      using (var og = Graphics.FromImage(outBmp)) {
        og.CompositingMode = CompositingMode.SourceCopy;
        og.CompositingQuality = CompositingQuality.HighQuality;
        og.InterpolationMode = InterpolationMode.HighQualityBicubic;
        og.SmoothingMode = SmoothingMode.HighQuality;
        og.PixelOffsetMode = PixelOffsetMode.HighQuality;
        og.DrawImage(hiBmp, 0, 0, ${BADGE_ICON}, ${BADGE_ICON});
      }
      return outBmp;
    }
  }

  IntPtr IconFor(string label, string fill, float pad) {
    string key = label + "|" + fill + "|" + pad.ToString("0");
    IntPtr cached;
    if (_cache.TryGetValue(key, out cached) && cached != IntPtr.Zero) return cached;
    using (var bmp = Render(label, fill, pad)) {
      IntPtr hIcon = bmp.GetHicon();
      _cache[key] = hIcon;
      return hIcon;
    }
  }

  public string Set(IntPtr window, string label, string fill, float pad) {
    var hwnd = window != IntPtr.Zero ? window : FindWindow();
    if (hwnd == IntPtr.Zero) return "SKIP";
    _lastHwnd = hwnd;
    int hr = _taskbar.SetOverlayIcon(hwnd, IconFor(label, fill, pad), label + " unread");
    return hr == 0 ? ("OK:0x" + hwnd.ToString("X")) : ("ERR:0x" + hr.ToString("X8"));
  }

  public string Clear(IntPtr window) {
    var hwnd = window != IntPtr.Zero ? window : FindWindow();
    if (hwnd == IntPtr.Zero) hwnd = _lastHwnd;
    if (hwnd == IntPtr.Zero) return "SKIP";
    int hr = _taskbar.SetOverlayIcon(hwnd, IntPtr.Zero, "");
    return hr == 0 ? ("OK:0x" + hwnd.ToString("X")) : ("ERR:0x" + hr.ToString("X8"));
  }

  public void Dispose() {
    try {
      if (_lastHwnd != IntPtr.Zero) _taskbar.SetOverlayIcon(_lastHwnd, IntPtr.Zero, "");
    } catch {}
    foreach (var entry in _cache) {
      if (entry.Value != IntPtr.Zero) {
        try { DestroyIcon(entry.Value); } catch {}
      }
    }
    _cache.Clear();
  }
}
'@

$bridge = New-Object TaskbarBadgeBridge(,[uint32[]]$targetPids)
try {
  [Console]::Out.WriteLine('READY')
  [Console]::Out.Flush()
  while ($true) {
    $line = [Console]::In.ReadLine()
    if ($null -eq $line) { break }
    $cmd = $line.Trim()
    if ($cmd -eq '') { continue }
    if ($cmd -eq 'EXIT') { break }
    if ($cmd -eq 'CLEAR') {
      [Console]::Out.WriteLine($bridge.Clear([IntPtr]::Zero))
      [Console]::Out.Flush()
    } elseif ($cmd -match '^SET ([1-9]|9\\+) (#[0-9A-Fa-f]{6}) (\\d{1,3})$') {
      $label = $Matches[1]
      $fill = $Matches[2]
      $pad = [single]$Matches[3]
      [Console]::Out.WriteLine($bridge.Set([IntPtr]::Zero, $label, $fill, $pad))
      [Console]::Out.Flush()
    } else {
      [Console]::Out.WriteLine('ERR:INVALID')
      [Console]::Out.Flush()
    }
  }
} finally {
  $bridge.Dispose()
}
`
}

/** One badge to apply: the count, and the look it is drawn in. */
export interface TaskbarBadgeLook {
  count: number
  /** A fill name from `TASKBAR_BADGE_COLORS`. */
  color: string
  /** A size name from `TASKBAR_BADGE_SIZES`. */
  size: string
}

/** What the route and the service answer about the badge standing now. */
export interface TaskbarBadgeCapability {
  supported: boolean
  /** The glyph standing right now, or an empty string. */
  label: string
}

/** The badge service the host half owns for the life of its routes. */
export interface TaskbarBadgeService {
  readonly supported: boolean
  /** Apply one look; the answer says which glyph stands after the call. */
  setBadge(look: TaskbarBadgeLook): TaskbarBadgeCapability
  dispose(): void
}

/** Where a test or an unusual host can override the platform answers. */
export interface TaskbarBadgeOptions {
  supported?: boolean
  /** The process ids searched for the window, most likely first. */
  pids?: readonly number[]
  /** The window's own process is the host; its parent is the fallback (the desktop host's shape). */
  spawn?: typeof spawn
  idleMs?: number
  /** Log every answer the worker gives, which a one-off check reads and a host never needs. */
  verbose?: boolean
}

/**
 * Create the badge service. No worker runs until a nonzero count stands, and the
 * worker leaves on its own once the badge is cleared.
 */
export function createTaskbarBadge(options: TaskbarBadgeOptions = {}): TaskbarBadgeService {
  const spawnFn = options.spawn ?? spawn
  // The host's own process carries the window in the desktop shape; the parent is
  // the fallback for a host that runs the window itself (D119).
  const pids = options.pids ?? [process.pid, process.ppid]
  const idleMs = options.idleMs ?? IDLE_SHUTDOWN_MS
  const supported = options.supported ?? taskbarBadgeSupported()
  const verbose = options.verbose === true

  let worker: ChildProcess | null = null
  /** The look applied so far, which dedupes a repeated count and re-draws a new look. */
  let applied = ''
  let idleTimer: NodeJS.Timeout | null = null
  let disposed = false
  /** Whether the missing-window answer has been reported; it repeats every update. */
  let skipped = false

  function clearIdle() {
    if (idleTimer === null) return
    clearTimeout(idleTimer)
    idleTimer = null
  }

  function stopWorker() {
    clearIdle()
    const child = worker
    worker = null
    if (child === null) return
    try {
      if (child.stdin !== null && !child.stdin.destroyed) {
        child.stdin.write('CLEAR\nEXIT\n')
        child.stdin.end()
      } else {
        child.kill()
      }
    } catch {
      // The worker is going away either way; a closed pipe is the exit it asked for.
      child.kill()
    }
  }

  function scheduleIdle() {
    clearIdle()
    if (disposed || worker === null || applied !== '') return
    if (idleMs === 0) {
      stopWorker()
      return
    }
    idleTimer = setTimeout(() => {
      idleTimer = null
      if (!disposed && applied === '') stopWorker()
    }, idleMs)
    idleTimer.unref()
  }

  function ensureWorker(): ChildProcess | null {
    if (!supported || disposed) return null
    if (worker !== null && !worker.killed && worker.exitCode === null) return worker
    const exe = join(process.env.SystemRoot ?? 'C:\\Windows', 'System32', 'WindowsPowerShell', 'v1.0', 'powershell.exe')
    const encoded = Buffer.from(badgeWorkerScript(pids), 'utf16le').toString('base64')
    const child = spawnFn(exe, ['-NoProfile', '-NonInteractive', '-EncodedCommand', encoded], {
      stdio: ['pipe', 'pipe', 'pipe'],
      windowsHide: true,
    })
    worker = child
    child.stdout?.on('data', (chunk: Buffer) => {
      for (const raw of String(chunk).split(/\r?\n/)) {
        const line = raw.trim()
        if (line === '') continue
        if (verbose) console.log(`taskbar badge worker: ${line}`)
        // The worker answers rather than throwing at the host: a refusal is worth
        // one line, and a window the lookup cannot find is worth one as well,
        // since it repeats with every count (D12).
        if (line.startsWith('ERR:')) console.warn(`dsh-claude-style-hb: taskbar badge ${line}`)
        if (line === 'SKIP' && !skipped) {
          skipped = true
          console.warn('dsh-claude-style-hb: taskbar badge skipped: no visible window to carry it')
        }
      }
    })
    child.stderr?.resume()
    child.on('error', () => {
      if (worker === child) worker = null
    })
    child.on('exit', () => {
      if (worker !== child) return
      worker = null
      clearIdle()
    })
    return child
  }

  function write(command: string) {
    const child = ensureWorker()
    if (child === null) return
    child.stdin?.write(`${command}\n`)
  }

  function apply(label: string, fill: string, inset: number) {
    if (!supported || disposed) return
    if (label !== '') {
      clearIdle()
      const look = `${label}|${fill}|${inset}`
      if (look === applied && worker !== null && !worker.killed && worker.exitCode === null) return
      applied = look
      write(`SET ${label} ${fill} ${inset}`)
      return
    }
    applied = ''
    // A cleared badge starts no worker of its own: one already running hears
    // CLEAR and leaves once the idle window passes with nothing to draw.
    if (worker !== null) write('CLEAR')
    scheduleIdle()
  }

  return {
    supported,
    setBadge(look: TaskbarBadgeLook) {
      const label = badgeLabel(look.count)
      apply(label, badgeFill(look.color), badgeInset(look.size))
      return { supported, label }
    },
    dispose() {
      if (disposed) return
      disposed = true
      applied = ''
      stopWorker()
    },
  }
}
