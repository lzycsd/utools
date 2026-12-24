// 预加载脚本
const fs = require('fs');
const path = require('path');
const os = require('os');
const { execFileSync } = require('child_process');
const { TextDecoder } = require('util');
const createScreenshotBridge = require('./screenshot_bridge.js');

function _isValidIPv4(value) {
  const v = String(value || '').trim();
  const parts = v.split('.');
  if (parts.length !== 4) return false;
  return parts.every(p => /^\d{1,3}$/.test(p) && Number(p) >= 0 && Number(p) <= 255);
}

function _decodeOutput(buf) {
  if (!buf || !buf.length) return '';
  try {
    return new TextDecoder('gbk').decode(buf);
  } catch (e) {
    return Buffer.from(buf).toString('utf8');
  }
}

function _resolveRouteExe() {
  const systemRoot = process.env.SystemRoot || process.env.windir || 'C:\\Windows';
  const candidate = path.join(systemRoot, 'System32', 'route.exe');
  return fs.existsSync(candidate) ? candidate : 'route';
}

function _resolvePowerShellExe() {
  const systemRoot = process.env.SystemRoot || process.env.windir || 'C:\\Windows';
  const candidate = path.join(systemRoot, 'System32', 'WindowsPowerShell', 'v1.0', 'powershell.exe');
  return fs.existsSync(candidate) ? candidate : 'powershell.exe';
}

function _psQuote(value) {
  return String(value).replace(/'/g, "''");
}

function _isElevationText(text) {
  return /elevation|提升|拒绝访问|Access is denied/i.test(text || '');
}

function _execRouteDirect(args) {
  try {
    const stdout = execFileSync(_resolveRouteExe(), args, {
      windowsHide: true,
      timeout: 10000,
      encoding: 'buffer'
    });
    return { success: true, output: _decodeOutput(stdout).trim() };
  } catch (error) {
    const out = (_decodeOutput(error.stdout) + _decodeOutput(error.stderr)).trim();
    return {
      success: false,
      output: out,
      code: error.status,
      needElevation: _isElevationText(out)
    };
  }
}

function _formatRouteResult(action, raw) {
  const success = !!(raw && raw.success);
  const output = (raw && raw.output) || '';
  let message;
  if (success) {
    message = action === 'add' ? '路由已生效（重启后失效）' : '路由已从系统路由表移除';
  } else if (raw && raw.needElevation) {
    message = '需要管理员权限';
  } else if (_isElevationText(output)) {
    message = '需要管理员权限，请在弹出的 UAC 窗口中点击「是」';
  } else if (/already exists|已存在/i.test(output)) {
    message = '系统中已存在相同路由，如需修改请先撤销该路由';
  } else {
    message = output.trim() || (action === 'add' ? '路由执行失败' : '路由撤销失败');
  }
  return { success, message, output, code: raw && raw.code };
}

const ROUTE_WORKER_SCRIPT = [
  'param(',
  '  [Parameter(Mandatory=$true)][string]$InputPath,',
  '  [Parameter(Mandatory=$true)][string]$OutputPath',
  ')',
  "$ErrorActionPreference = 'Continue'",
  "$result = @{ ok = $false; results = @(); error = '' }",
  'try {',
  '  $raw = Get-Content -LiteralPath $InputPath -Raw -Encoding UTF8',
  '  $payload = $raw | ConvertFrom-Json',
  "  $routeExe = Join-Path (Join-Path $env:SystemRoot 'System32') 'route.exe'",
  '  $outList = New-Object System.Collections.ArrayList',
  '  foreach ($item in @($payload.commands)) {',
  '    $action = [string]$item.action',
  '    $dest = [string]$item.dest',
  '    $mask = [string]$item.mask',
  '    $gateway = [string]$item.gateway',
  "    if ($action -eq 'add') {",
  "      $arguments = @('add', $dest, 'mask', $mask, $gateway)",
  '    } else {',
  "      $arguments = @('delete', $dest, 'mask', $mask)",
  '    }',
  '    $output = (& $routeExe @arguments 2>&1 | Out-String)',
  '    $code = $LASTEXITCODE',
  '    [void]$outList.Add([pscustomobject]@{ success = ($code -eq 0); code = $code; output = $output.Trim() })',
  '  }',
  '  $result.results = $outList.ToArray()',
  '  $result.ok = $true',
  '} catch {',
  '  $result.error = $_.Exception.Message',
  '}',
  '  $json = $result | ConvertTo-Json -Depth 5 -Compress',
  '  [System.IO.File]::WriteAllText($OutputPath, $json, (New-Object System.Text.UTF8Encoding($false)))'
].join('\n');

function _runElevatedRouteBatch(items) {
  const psExe = _resolvePowerShellExe();
  let tempDir = '';
  try {
    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'devclaw-route-'));
    const inputPath = path.join(tempDir, 'commands.json');
    const outputPath = path.join(tempDir, 'result.json');
    const workerPath = path.join(tempDir, 'worker.ps1');
    const launcherPath = path.join(tempDir, 'launcher.ps1');

    fs.writeFileSync(inputPath, JSON.stringify({
      commands: items.map(item => ({
        action: item.action,
        dest: item.dest,
        mask: item.mask,
        gateway: item.gateway
      }))
    }), 'utf8');
    fs.writeFileSync(workerPath, ROUTE_WORKER_SCRIPT, 'utf8');

    const argList = "@('-NoProfile','-ExecutionPolicy','Bypass','-File','" + _psQuote(workerPath) +
      "','-InputPath','" + _psQuote(inputPath) + "','-OutputPath','" + _psQuote(outputPath) + "')";
    const launcher = "$p = Start-Process -FilePath '" + _psQuote(psExe) + "' -Verb RunAs -PassThru -Wait -WindowStyle Hidden -ArgumentList " +
      argList + '\nexit $p.ExitCode\n';
    fs.writeFileSync(launcherPath, launcher, 'utf8');

    let launchError = '';
    try {
      execFileSync(psExe, ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', launcherPath], {
        windowsHide: true,
        timeout: 120000,
        encoding: 'buffer',
        stdio: ['ignore', 'pipe', 'pipe']
      });
    } catch (error) {
      launchError = (_decodeOutput(error.stdout) + _decodeOutput(error.stderr)).trim();
    }

    if (!fs.existsSync(outputPath)) {
      const canceled = !launchError || /cancel|取消|拒绝|denied/i.test(launchError);
      const message = canceled ? '已取消管理员权限确认，路由未执行' : ('提权执行失败：' + launchError);
      return items.map(() => ({ success: false, message, output: launchError, code: -1 }));
    }

    let parsed;
    try {
      parsed = JSON.parse(fs.readFileSync(outputPath, 'utf8'));
    } catch (e) {
      const message = '提权执行结果解析失败：' + e.message;
      return items.map(() => ({ success: false, message, output: '', code: -1 }));
    }

    if (!parsed || !parsed.ok) {
      const message = '提权执行失败：' + ((parsed && parsed.error) || '未知错误');
      return items.map(() => ({ success: false, message, output: '', code: -1 }));
    }

    let rawResults = parsed.results;
    if (!Array.isArray(rawResults)) rawResults = rawResults ? [rawResults] : [];
    return items.map((item, index) => {
      const raw = rawResults[index] || { success: false, output: '' };
      return _formatRouteResult(item.action, {
        success: !!raw.success,
        output: raw.output || '',
        code: raw.code
      });
    });
  } catch (error) {
    const message = '提权执行失败：' + (error && error.message ? error.message : String(error));
    return items.map(() => ({ success: false, message, output: '', code: -1 }));
  } finally {
    if (tempDir) {
      try { fs.rmSync(tempDir, { recursive: true, force: true }); } catch (e) {}
    }
  }
}

function _validateRoutePayload(payload) {
  const action = payload && payload.action;
  const dest = String(payload && payload.dest || '').trim();
  const mask = String(payload && payload.mask || '').trim();
  const gateway = String(payload && payload.gateway || '').trim();
  if (action !== 'add' && action !== 'delete') return { error: '不支持的路由操作类型' };
  if (!_isValidIPv4(dest)) return { error: '目标网段格式不正确' };
  if (!_isValidIPv4(mask)) return { error: '子网掩码格式不正确' };
  if (action === 'add') {
    if (!_isValidIPv4(gateway)) return { error: '网关格式不正确' };
    return { action, dest, mask, gateway, args: ['add', dest, 'mask', mask, gateway] };
  }
  return { action, dest, mask, gateway: '', args: ['delete', dest, 'mask', mask] };
}

function _runRouteCommands(payloads) {
  const list = Array.isArray(payloads) ? payloads : [];
  if (list.length === 0) return [];
  if (os.platform() !== 'win32') {
    return list.map(() => ({ success: false, message: '路由设置仅支持 Windows 系统', output: '' }));
  }

  const results = new Array(list.length);
  const validEntries = [];
  list.forEach((payload, index) => {
    const item = _validateRoutePayload(payload);
    if (item.error) {
      results[index] = { success: false, message: item.error, output: '' };
    } else {
      validEntries.push({ index, item });
    }
  });
  if (validEntries.length === 0) return results;

  const directResults = validEntries.map(entry => _execRouteDirect(entry.item.args));
  if (directResults.some(raw => raw.needElevation)) {
    const elevatedResults = _runElevatedRouteBatch(validEntries.map(entry => entry.item));
    validEntries.forEach((entry, index) => {
      results[entry.index] = elevatedResults[index];
    });
    return results;
  }

  validEntries.forEach((entry, index) => {
    results[entry.index] = _formatRouteResult(entry.item.action, directResults[index]);
  });
  return results;
}

function _resolveHostsPath() {
  const platform = os.platform();
  if (platform === 'win32') {
    const sysDrive = process.env.SystemDrive || process.env.SystemRoot?.slice(0, 2) || 'C:';
    return path.join(sysDrive, 'Windows', 'System32', 'drivers', 'etc', 'hosts');
  } else if (platform === 'darwin') {
    return '/etc/hosts';
  }
  return '/etc/hosts';
}

function _readFileSafe(filePath) {
  try {
    return fs.readFileSync(filePath, 'utf8');
  } catch (error) {
    console.error('读取文件失败:', error);
    return null;
  }
}

function _writeFileSafe(filePath, content) {
  try {
    const dir = path.dirname(filePath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    fs.writeFileSync(filePath, content, 'utf8');
    return true;
  } catch (error) {
    console.error('写入文件失败:', error);
    return false;
  }
}

function _checkFilePermission(filePath) {
  const result = { exists: false, readable: false, writable: false, error: '' };
  try {
    if (!fs.existsSync(filePath)) {
      result.error = '文件不存在';
      return result;
    }
    result.exists = true;
    try {
      fs.accessSync(filePath, fs.constants.R_OK);
      result.readable = true;
    } catch (e) {
      result.error = '没有读取权限';
    }
    try {
      fs.accessSync(filePath, fs.constants.W_OK);
      result.writable = true;
    } catch (e) {
      if (!result.error) {
        result.error = '没有写入权限';
      }
    }
  } catch (error) {
    result.error = error.message;
  }
  return result;
}

window.utoolsApi = {
  getHostsPath: () => {
    return _resolveHostsPath();
  },
  checkHostsPermission: () => {
    return _checkFilePermission(_resolveHostsPath());
  },
  readHostsFile: () => {
    return _readFileSafe(_resolveHostsPath());
  },
  writeHostsFile: (content) => {
    return _writeFileSafe(_resolveHostsPath(), content === null || content === undefined ? '' : String(content));
  },
  saveSettingsFile: (content) => {
    try {
      const downloads = utools.getPath('downloads') || '';
      const savePath = utools.showSaveDialog({
        title: '保存配置文件',
        defaultPath: downloads ? path.join(downloads, 'devclaw-settings.json') : 'devclaw-settings.json',
        filters: [{ name: 'JSON 文件', extensions: ['json'] }]
      });
      if (!savePath) {
        return { success: false, canceled: true };
      }
      const success = _writeFileSafe(savePath, content === null || content === undefined ? '' : String(content));
      if (!success) {
        return { success: false, canceled: false, error: '配置文件写入失败' };
      }
      return { success: true, canceled: false, path: savePath };
    } catch (error) {
      return { success: false, canceled: false, error: error && error.message ? error.message : String(error) };
    }
  },
  loadSettingsFile: () => {
    try {
      const filePaths = utools.showOpenDialog({
        title: '选择配置文件',
        filters: [{ name: 'JSON 文件', extensions: ['json'] }],
        properties: ['openFile']
      });
      if (!filePaths || filePaths.length === 0) {
        return { success: false, canceled: true };
      }
      const content = _readFileSafe(filePaths[0]);
      if (content === null || content === undefined) {
        return { success: false, canceled: false, error: '文件读取失败' };
      }
      return { success: true, canceled: false, content };
    } catch (error) {
      return { success: false, canceled: false, error: error && error.message ? error.message : String(error) };
    }
  },
  getRouteTable: () => {
    if (os.platform() !== 'win32') {
      return { success: false, message: '路由设置仅支持 Windows 系统', output: '' };
    }
    try {
      const stdout = execFileSync(_resolveRouteExe(), ['print'], {
        windowsHide: true,
        timeout: 10000,
        encoding: 'buffer'
      });
      return { success: true, message: '', output: _decodeOutput(stdout).replace(/\s+$/, '') };
    } catch (error) {
      const out = (_decodeOutput(error.stdout) + _decodeOutput(error.stderr)).trim();
      return { success: false, message: out || (error && error.message) || '读取路由表失败', output: out };
    }
  },
  runRouteCommand: (payload) => {
    const results = _runRouteCommands([payload]);
    return results[0] || { success: false, message: '执行失败', output: '' };
  },
  runRouteCommands: (payloads) => {
    return _runRouteCommands(payloads);
  }
};

Object.assign(window.utoolsApi, createScreenshotBridge({ utools, fs, path, os }));
