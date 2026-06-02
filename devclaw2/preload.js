// 预加载脚本
const fs = require('fs');
const path = require('path');
const os = require('os');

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

window.utoolsApi = {
  readFile: (filePath) => {
    try {
      return fs.readFileSync(filePath, 'utf8');
    } catch (error) {
      console.error('读取文件失败:', error);
      return null;
    }
  },
  writeFile: (filePath, content) => {
    try {
      const dir = path.dirname(filePath);
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
      fs.writeFileSync(filePath, content);
      return true;
    } catch (error) {
      console.error('写入文件失败:', error);
      return false;
    }
  },
  getHostsPath: () => {
    return _resolveHostsPath();
  },
  getPlatform: () => {
    return { platform: os.platform(), release: os.release(), hostname: os.hostname() };
  },
  checkFilePermission: (filePath) => {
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
};
