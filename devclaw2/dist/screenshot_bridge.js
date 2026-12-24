// 截图工具主控制器（运行于 preload.js 上下文）
const crypto = require('crypto')
const { execFileSync, execFile, spawn } = require('child_process')
const { ipcRenderer, clipboard, nativeImage } = require('electron')

const SETTINGS_KEY = 'devClawScreenshotSettings'
const OVERLAY_TEMP_DIR_NAME = 'devclaw-screenshot'
const PLUGIN_WINDOW_TITLE = 'DevClaw'
const UTools_PROCESS_NAME = 'uTools'

module.exports = function createScreenshotBridge({ utools, fs, path, os }) {
  const sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms))
  const clamp = (v, min, max) => Math.min(max, Math.max(min, v))
  const pad2 = (n) => String(n).padStart(2, '0')

  const defaultSettings = {
    saveDir: '',
    format: 'png',
    quality: 90,
    historyMax: 50,
    notifyOnCopy: true,
    returnAfterCapture: true,
    hideWindowOnCapture: true,
    hideWindowOnColorPick: true,
    autoPin: true
  }

  function genId(prefix) {
    return prefix + '-' + Date.now().toString(36) + '-' + crypto.randomBytes(3).toString('hex')
  }

  function getDataRoot() {
    try {
      if (typeof utools.getPluginLocalDataPath === 'function') {
        const dir = utools.getPluginLocalDataPath()
        if (dir) return dir
      }
    } catch (e) {}
    return path.join(os.homedir(), '.devclaw')
  }

  function getPluginTempBase() {
    try {
      if (typeof utools.getPluginTempPath === 'function') {
        const dir = utools.getPluginTempPath()
        if (dir) return dir
      }
    } catch (e) {}
    return path.join(os.tmpdir(), OVERLAY_TEMP_DIR_NAME)
  }

  function safeRemove(filePath) {
    if (!filePath) return
    try {
      if (fs.existsSync(filePath)) fs.unlinkSync(filePath)
    } catch (e) {}
  }

  function normalizeSettings(raw) {
    const data = raw && typeof raw === 'object' ? raw : {}
    const format = ['png', 'jpeg', 'webp'].includes(data.format) ? data.format : defaultSettings.format
    const quality = clamp(Math.round(Number(data.quality) || defaultSettings.quality), 40, 100)
    const historyMax = clamp(Math.round(Number(data.historyMax) || defaultSettings.historyMax), 5, 500)
    return {
      saveDir: typeof data.saveDir === 'string' ? data.saveDir : '',
      format,
      quality,
      historyMax,
      notifyOnCopy: data.notifyOnCopy !== false,
      returnAfterCapture: data.returnAfterCapture !== false,
      hideWindowOnCapture: data.hideWindowOnCapture !== false,
      hideWindowOnColorPick: data.hideWindowOnColorPick !== false,
      autoPin: data.autoPin !== false
    }
  }

  function getSettings() {
    let data = null
    try {
      const raw = utools.dbStorage.getItem(SETTINGS_KEY)
      if (raw) data = typeof raw === 'string' ? JSON.parse(raw) : raw
    } catch (e) {
      data = null
    }
    return normalizeSettings(data)
  }

  function saveSettings(patch) {
    const next = normalizeSettings({ ...getSettings(), ...(patch || {}) })
    try {
      utools.dbStorage.setItem(SETTINGS_KEY, JSON.stringify(next))
    } catch (e) {
      console.error('[DevClaw] 保存截图设置失败:', e)
    }
    enforceHistoryLimit(next.historyMax)
    return next
  }

  function enforceHistoryLimit(max) {
    try {
      const list = readHistoryMeta()
      if (list.length <= max) return
      const keep = list.slice(0, max)
      list.slice(max).forEach(item => {
        if (item && item.id) removeHistoryFiles(item.id)
      })
      writeHistoryMeta(keep)
    } catch (e) {}
  }

  function getDefaultSaveDir() {
    try {
      const pictures = utools.getPath('pictures')
      if (pictures) return path.join(pictures, 'DevClaw')
    } catch (e) {}
    try {
      const downloads = utools.getPath('downloads')
      if (downloads) return path.join(downloads, 'DevClaw')
    } catch (e) {}
    try {
      return path.join(os.homedir(), 'DevClaw')
    } catch (e) {
      return ''
    }
  }

  function getEffectiveSaveDir(settings) {
    if (settings && settings.saveDir) {
      try {
        if (!fs.existsSync(settings.saveDir)) fs.mkdirSync(settings.saveDir, { recursive: true })
        if (fs.existsSync(settings.saveDir)) return settings.saveDir
      } catch (e) {}
    }
    const fallback = getDefaultSaveDir()
    try {
      if (fallback && !fs.existsSync(fallback)) fs.mkdirSync(fallback, { recursive: true })
    } catch (e) {}
    return fallback
  }

  function buildFilename(ext) {
    const d = new Date()
    return `Screenshot_${d.getFullYear()}${pad2(d.getMonth() + 1)}${pad2(d.getDate())}_${pad2(d.getHours())}${pad2(d.getMinutes())}${pad2(d.getSeconds())}.${ext}`
  }

  function getOverlayTempDir() {
    const dir = path.join(os.tmpdir(), OVERLAY_TEMP_DIR_NAME)
    try {
      fs.mkdirSync(dir, { recursive: true })
    } catch (e) {}
    return dir
  }

  function writeTempResult(buffer) {
    const dir = getOverlayTempDir()
    const filePath = path.join(dir, 'result-' + genId('r') + '.png')
    fs.writeFileSync(filePath, buffer)
    return filePath
  }

  function removeFile(filePath) {
    safeRemove(filePath)
  }

  function cleanupOldTempFiles() {
    try {
      const dir = path.join(os.tmpdir(), OVERLAY_TEMP_DIR_NAME)
      if (!fs.existsSync(dir)) return
      const now = Date.now()
      fs.readdirSync(dir).forEach(name => {
        const full = path.join(dir, name)
        try {
          const st = fs.statSync(full)
          if (st.isFile() && now - st.mtimeMs > 24 * 3600 * 1000) fs.unlinkSync(full)
        } catch (e) {}
      })
    } catch (e) {}
  }

  // ---------------------------------------------------------------
  // 历史记录
  // ---------------------------------------------------------------

  function getCacheDir() {
    const dir = path.join(getDataRoot(), 'cache')
    try {
      fs.mkdirSync(dir, { recursive: true })
    } catch (e) {}
    return dir
  }

  function getLegacyHistoryDir() {
    return path.join(getDataRoot(), 'screenshots')
  }

  function getHistoryMetaFile() {
    return path.join(getCacheDir(), 'history.json')
  }

  function readHistoryMeta() {
    try {
      const raw = fs.readFileSync(getHistoryMetaFile(), 'utf8')
      const parsed = JSON.parse(raw)
      return Array.isArray(parsed) ? parsed : []
    } catch (e) {
      return []
    }
  }

  function writeHistoryMeta(list) {
    try {
      fs.writeFileSync(getHistoryMetaFile(), JSON.stringify(list), 'utf8')
    } catch (e) {
      console.error('[DevClaw] 写入历史索引失败:', e)
    }
  }

  function isValidHistoryId(id) {
    return /^[a-zA-Z0-9_-]+$/.test(String(id || ''))
  }

  function findHistoryEntry(id) {
    return readHistoryMeta().find(item => item && item.id === id) || null
  }

  function getHistoryThumbPath(id) {
    if (!isValidHistoryId(id)) return ''
    return path.join(getCacheDir(), id + '.thumb.jpg')
  }

  function getHistoryItemPath(id) {
    if (!isValidHistoryId(id)) return ''
    const entry = findHistoryEntry(id)
    if (entry && entry.filePath) return entry.filePath
    const legacy = path.join(getLegacyHistoryDir(), id + '.png')
    return fs.existsSync(legacy) ? legacy : ''
  }

  function removeHistoryFiles(id) {
    const entry = findHistoryEntry(id)
    if (entry && entry.filePath) safeRemove(entry.filePath)
    else safeRemove(path.join(getLegacyHistoryDir(), id + '.png'))
    safeRemove(getHistoryThumbPath(id))
    safeRemove(path.join(getLegacyHistoryDir(), id + '.thumb.jpg'))
  }

  function buildHistoryFilePath(dir, createdAt) {
    const d = new Date(createdAt || Date.now())
    const base = `Screenshot_${d.getFullYear()}${pad2(d.getMonth() + 1)}${pad2(d.getDate())}_${pad2(d.getHours())}${pad2(d.getMinutes())}${pad2(d.getSeconds())}`
    let name = base + '.png'
    let index = 1
    while (fs.existsSync(path.join(dir, name))) {
      name = base + '_' + index + '.png'
      index += 1
    }
    return path.join(dir, name)
  }

  async function writeHistoryThumb(id, imagePath) {
    try {
      if (utools.sharp) {
        const buf = await utools.sharp(imagePath)
          .resize({ width: 220, withoutEnlargement: true })
          .jpeg({ quality: 78 })
          .toBuffer()
        fs.writeFileSync(getHistoryThumbPath(id), buf)
      }
    } catch (e) {
      console.error('[DevClaw] 生成缩略图失败:', e)
    }
  }

  async function addHistoryEntry(imagePath, width, height, existingSavePath) {
    const settings = getSettings()
    const id = genId('shot')
    const createdAt = Date.now()
    const dir = getEffectiveSaveDir(settings)
    try {
      fs.mkdirSync(dir, { recursive: true })
    } catch (e) {}
    let dest = ''
    if (existingSavePath && fs.existsSync(existingSavePath)) {
      try {
        const sameDir = path.resolve(path.dirname(existingSavePath)).toLowerCase() === path.resolve(dir).toLowerCase()
        const isPng = path.extname(existingSavePath).toLowerCase() === '.png'
        if (sameDir && isPng) dest = existingSavePath
      } catch (e) {}
    }
    if (!dest) {
      dest = buildHistoryFilePath(dir, createdAt)
      fs.copyFileSync(imagePath, dest)
    }
    await writeHistoryThumb(id, dest)
    const list = readHistoryMeta()
    list.unshift({
      id,
      createdAt,
      width: Number(width) || 0,
      height: Number(height) || 0,
      filePath: dest,
      fileName: path.basename(dest)
    })
    const max = settings.historyMax
    const keep = list.slice(0, max)
    list.slice(max).forEach(item => {
      if (!item) return
      if (item.filePath) safeRemove(item.filePath)
      if (item.id) {
        safeRemove(getHistoryThumbPath(item.id))
        safeRemove(path.join(getLegacyHistoryDir(), item.id + '.thumb.jpg'))
      }
    })
    writeHistoryMeta(keep)
    return id
  }

  function getHistoryItems() {
    const list = readHistoryMeta()
    const items = []
    list.forEach(item => {
      if (!item || !item.id) return
      let imgPath = item.filePath || ''
      if (!imgPath || !fs.existsSync(imgPath)) {
        const legacy = path.join(getLegacyHistoryDir(), item.id + '.png')
        if (fs.existsSync(legacy)) imgPath = legacy
        else return
      }
      let thumbDataUrl = ''
      let thumbPath = getHistoryThumbPath(item.id)
      if (!fs.existsSync(thumbPath)) {
        const legacyThumb = path.join(getLegacyHistoryDir(), item.id + '.thumb.jpg')
        if (fs.existsSync(legacyThumb)) thumbPath = legacyThumb
      }
      try {
        if (fs.existsSync(thumbPath)) {
          thumbDataUrl = 'data:image/jpeg;base64,' + fs.readFileSync(thumbPath).toString('base64')
        }
      } catch (e) {}
      items.push({
        id: item.id,
        createdAt: item.createdAt || 0,
        width: item.width || 0,
        height: item.height || 0,
        fileName: item.fileName || '',
        thumbDataUrl
      })
    })
    return items
  }

  function migrateLegacyHistory() {
    try {
      const legacyDir = getLegacyHistoryDir()
      const legacyMetaFile = path.join(legacyDir, 'history.json')
      if (!fs.existsSync(legacyMetaFile)) return
      let oldList = []
      try {
        const parsed = JSON.parse(fs.readFileSync(legacyMetaFile, 'utf8'))
        if (Array.isArray(parsed)) oldList = parsed
      } catch (e) {
        oldList = []
      }
      const cacheDir = getCacheDir()
      try {
        fs.mkdirSync(cacheDir, { recursive: true })
      } catch (e) {}
      const existing = readHistoryMeta()
      const existingIds = new Set(existing.map(item => item && item.id))
      const targetDir = getEffectiveSaveDir(getSettings())
      try {
        fs.mkdirSync(targetDir, { recursive: true })
      } catch (e) {}
      const preserved = new Set()
      const migrated = []
      oldList.forEach(item => {
        if (!item || !item.id || existingIds.has(item.id)) return
        const oldPng = path.join(legacyDir, item.id + '.png')
        let newPath = ''
        if (fs.existsSync(oldPng)) {
          try {
            const dest = buildHistoryFilePath(targetDir, item.createdAt)
            fs.copyFileSync(oldPng, dest)
            safeRemove(oldPng)
            newPath = dest
          } catch (e) {
            newPath = oldPng
            preserved.add(path.basename(oldPng))
          }
        }
        const oldThumb = path.join(legacyDir, item.id + '.thumb.jpg')
        if (fs.existsSync(oldThumb)) {
          try {
            fs.copyFileSync(oldThumb, path.join(cacheDir, item.id + '.thumb.jpg'))
            safeRemove(oldThumb)
          } catch (e) {
            preserved.add(path.basename(oldThumb))
          }
        }
        migrated.push({
          id: item.id,
          createdAt: item.createdAt || Date.now(),
          width: item.width || 0,
          height: item.height || 0,
          filePath: newPath,
          fileName: newPath ? path.basename(newPath) : ''
        })
      })
      if (migrated.length) {
        writeHistoryMeta(existing.concat(migrated))
      }
      try {
        fs.readdirSync(legacyDir).forEach(name => {
          if (preserved.has(name)) return
          if (name === 'history.json' || name.endsWith('.png') || name.endsWith('.thumb.jpg')) {
            safeRemove(path.join(legacyDir, name))
          }
        })
        if (fs.readdirSync(legacyDir).length === 0) fs.rmdirSync(legacyDir)
      } catch (e) {}
    } catch (e) {
      console.error('[DevClaw] 迁移旧版截图历史失败:', e)
    }
  }

  async function writeImageWithFormat(srcPath, destPath, format, quality) {
    const q = clamp(Math.round(Number(quality) || 90), 40, 100)
    if (format === 'jpeg') {
      await utools.sharp(srcPath).jpeg({ quality: q }).toFile(destPath)
    } else if (format === 'webp') {
      await utools.sharp(srcPath).webp({ quality: q }).toFile(destPath)
    } else {
      fs.copyFileSync(srcPath, destPath)
    }
  }

  async function saveImageWithDialog(imagePath, width, height) {
    const settings = getSettings()
    const format = settings.format
    const extMap = { png: 'png', jpeg: 'jpg', webp: 'webp' }
    const ext = extMap[format] || 'png'
    const dir = getEffectiveSaveDir(settings)
    const defaultName = buildFilename(ext)
    let savePath
    try {
      savePath = utools.showSaveDialog({
        title: '保存截图',
        defaultPath: path.join(dir, defaultName),
        filters: [{ name: format.toUpperCase() + ' 图片', extensions: [ext] }]
      })
    } catch (e) {
      return { success: false, canceled: false, error: e && e.message ? e.message : String(e) }
    }
    if (!savePath) return { success: false, canceled: true }
    if (!path.extname(savePath)) savePath += '.' + ext
    try {
      await writeImageWithFormat(imagePath, savePath, format, settings.quality)
      return { success: true, canceled: false, path: savePath }
    } catch (e) {
      return { success: false, canceled: false, error: e && e.message ? e.message : String(e) }
    }
  }

  // ---------------------------------------------------------------
  // 贴图窗口管理
  // ---------------------------------------------------------------

  const pins = new Map()
  let pinsVisible = true
  let pinMenuState = null

  function getPinTempDir() {
    const dir = path.join(getPluginTempBase(), 'pins')
    try {
      fs.mkdirSync(dir, { recursive: true })
    } catch (e) {}
    return dir
  }

  function getCursorDisplayInfo() {
    let point = { x: 0, y: 0 }
    try {
      point = utools.getCursorScreenPoint() || point
    } catch (e) {}
    let display = null
    try {
      if (utools.getDisplayNearestPoint) display = utools.getDisplayNearestPoint(point)
    } catch (e) {}
    if (!display) {
      try {
        const all = utools.getAllDisplays ? utools.getAllDisplays() : []
        display = all && all.length ? all[0] : null
      } catch (e) {}
    }
    const scaleFactor = (display && display.scaleFactor) || 1
    const workArea = (display && display.workArea) || { x: 0, y: 0, width: 1280, height: 800 }
    return { point, display, scaleFactor, workArea }
  }

  function prunePins() {
    let changed = false
    for (const [id, pin] of Array.from(pins.entries())) {
      let dead = false
      try {
        dead = !pin.win || pin.win.isDestroyed()
      } catch (e) {
        dead = true
      }
      if (dead) {
        pin.closed = true
        if (pin.readyTimer) clearTimeout(pin.readyTimer)
        if (pin.sourcePath) safeRemove(pin.sourcePath)
        pins.delete(id)
        changed = true
      }
    }
    if (pins.size === 0) pinsVisible = true
    return changed
  }

  function getPinsState() {
    prunePins()
    return { count: pins.size, visible: pinsVisible, ids: Array.from(pins.keys()) }
  }

  function sendPinToast(pin, message) {
    try {
      if (pin && pin.win && !pin.win.isDestroyed()) {
        pin.win.webContents.send('devclaw-pin:toast', { message })
      }
    } catch (e) {}
  }

  function showPinMenuWindow(rec) {
    if (!rec || rec.closed || !rec.win) return
    try {
      if (rec.win.isDestroyed()) return
    } catch (e) {
      return
    }
    if (rec.readyTimer) {
      clearTimeout(rec.readyTimer)
      rec.readyTimer = null
    }
    if (rec.shown) return
    rec.shown = true
    try {
      rec.win.setBounds({ x: rec.x, y: rec.y, width: rec.width, height: rec.height })
      rec.win.setAlwaysOnTop(true, 'screen-saver')
      rec.win.show()
      if (rec.win.focus) rec.win.focus()
      if (rec.win.focusOnWebView) rec.win.focusOnWebView()
    } catch (e) {}
  }

  function closePinMenu(menuId) {
    if (!pinMenuState) return
    if (menuId && pinMenuState.id !== menuId) return
    const rec = pinMenuState
    pinMenuState = null
    rec.closed = true
    if (rec.readyTimer) {
      clearTimeout(rec.readyTimer)
      rec.readyTimer = null
    }
    try {
      if (rec.win && !rec.win.isDestroyed()) rec.win.close()
    } catch (e) {}
  }

  function openPinMenu(pin) {
    if (!pin || pin.closed) return
    closePinMenu()
    const menuId = genId('pmenu')
    const width = 168
    const height = pin.type === 'image' ? 136 : 104
    const info = getCursorDisplayInfo()
    const wa = info.workArea
    const x = clamp(Math.round(info.point.x), Math.round(wa.x), Math.round(wa.x + Math.max(0, wa.width - width)))
    const y = clamp(Math.round(info.point.y), Math.round(wa.y), Math.round(wa.y + Math.max(0, wa.height - height)))
    const url = 'pin/index.html?mode=menu' +
      '&menuId=' + encodeURIComponent(menuId) +
      '&pinId=' + encodeURIComponent(pin.pinId) +
      '&type=' + encodeURIComponent(pin.type)
    let win = null
    try {
      win = utools.createBrowserWindow(url, {
        show: false,
        title: '贴图菜单',
        x,
        y,
        width,
        height,
        frame: false,
        transparent: true,
        backgroundColor: '#00000000',
        resizable: false,
        movable: false,
        minimizable: false,
        maximizable: false,
        fullscreenable: false,
        skipTaskbar: true,
        alwaysOnTop: true,
        hasShadow: false,
        roundedCorners: false,
        webPreferences: { preload: 'pin_preload.js' }
      })
    } catch (e) {
      console.error('[DevClaw] 创建贴图菜单失败:', e)
    }
    if (!win) return
    const rec = {
      id: menuId,
      win,
      x,
      y,
      width,
      height,
      shown: false,
      closed: false,
      readyTimer: null
    }
    pinMenuState = rec
    rec.readyTimer = setTimeout(() => {
      if (pinMenuState === rec) showPinMenuWindow(rec)
    }, 900)
  }

  function cleanupPinRecord(pinId) {
    const pin = pins.get(pinId)
    if (!pin) return
    pin.closed = true
    if (pin.readyTimer) {
      clearTimeout(pin.readyTimer)
      pin.readyTimer = null
    }
    pins.delete(pinId)
    if (pin.sourcePath) safeRemove(pin.sourcePath)
    if (pins.size === 0) pinsVisible = true
    if (pinMenuState) closePinMenu()
  }

  function closePin(pinId) {
    const pin = pins.get(pinId)
    if (!pin) return
    try {
      if (pin.win && !pin.win.isDestroyed()) pin.win.close()
    } catch (e) {}
    cleanupPinRecord(pinId)
  }

  function closeAllPins() {
    closePinMenu()
    Array.from(pins.keys()).forEach(id => closePin(id))
    pinsVisible = true
    return getPinsState()
  }

  function togglePins(force) {
    prunePins()
    if (pins.size === 0) return getPinsState()
    const target = typeof force === 'boolean' ? force : !pinsVisible
    pins.forEach(pin => {
      try {
        if (!pin.win || pin.win.isDestroyed()) return
        if (target) pin.win.show()
        else pin.win.hide()
      } catch (e) {}
    })
    pinsVisible = target
    return getPinsState()
  }

  function ensurePinsVisible() {
    prunePins()
    if (pins.size > 0 && !pinsVisible) togglePins(true)
  }

  function showPinWithBounds(pin, width, height) {
    if (!pin || pin.closed) return
    if (pin.readyTimer) {
      clearTimeout(pin.readyTimer)
      pin.readyTimer = null
    }
    const finalW = Math.max(20, Math.round(width || pin.width || 120))
    const finalH = Math.max(20, Math.round(height || pin.height || 120))
    const wa = pin.workArea || getCursorDisplayInfo().workArea
    const x = clamp(Math.round(pin.x), Math.round(wa.x), Math.round(wa.x + Math.max(0, wa.width - finalW)))
    const y = clamp(Math.round(pin.y), Math.round(wa.y), Math.round(wa.y + Math.max(0, wa.height - finalH)))
    pin.x = x
    pin.y = y
    pin.width = finalW
    pin.height = finalH
    try {
      pin.win.setBounds({ x, y, width: finalW, height: finalH })
      pin.win.setAlwaysOnTop(true, 'screen-saver')
      pin.win.show()
      if (pin.win.focus) pin.win.focus()
      if (pin.win.focusOnWebView) pin.win.focusOnWebView()
      pin.win.webContents.send('devclaw-pin:position', { pinId: pin.pinId, x, y })
      pin.shown = true
    } catch (e) {
      console.error('[DevClaw] 显示贴图窗口失败:', e)
    }
  }

  async function createPinWindow(pinId, initPayload, meta) {
    let win = null
    try {
      win = utools.createBrowserWindow('pin/index.html?pinId=' + encodeURIComponent(pinId), {
        show: false,
        title: meta.type === 'text' ? '贴图 - 文本' : '贴图',
        x: meta.initialX,
        y: meta.initialY,
        width: 120,
        height: 120,
        frame: false,
        transparent: true,
        backgroundColor: '#00000000',
        resizable: false,
        movable: false,
        minimizable: false,
        maximizable: false,
        fullscreenable: false,
        skipTaskbar: true,
        alwaysOnTop: true,
        hasShadow: false,
        roundedCorners: false,
        webPreferences: { preload: 'pin_preload.js' }
      })
    } catch (e) {
      console.error('[DevClaw] 创建贴图窗口失败:', e)
    }
    if (!win) throw new Error('创建贴图窗口失败')
    const pin = {
      pinId,
      win,
      type: meta.type,
      text: meta.text || '',
      sourcePath: meta.sourcePath || '',
      width: 120,
      height: 120,
      x: meta.initialX,
      y: meta.initialY,
      workArea: meta.workArea,
      shown: false,
      closed: false,
      readyTimer: null,
      initPayload
    }
    pins.set(pinId, pin)
    pinsVisible = true
    try {
      win.webContents.send('devclaw-pin:init', initPayload)
    } catch (e) {}
    pin.readyTimer = setTimeout(() => {
      const current = pins.get(pinId)
      if (current && !current.shown && !current.closed) {
        showPinWithBounds(current, current.width || 160, current.height || 120)
      }
    }, 2500)
    return pin
  }

  async function createPinFromImageFile(sourcePath, options = {}) {
    if (!sourcePath || !fs.existsSync(sourcePath)) throw new Error('贴图图片不存在')
    ensurePinsVisible()
    const tempDir = getPinTempDir()
    const pinId = genId('pin')
    const tempPath = path.join(tempDir, pinId + '.png')
    fs.copyFileSync(sourcePath, tempPath)
    const info = getCursorDisplayInfo()
    const initial = options.position && Number.isFinite(options.position.x) && Number.isFinite(options.position.y)
      ? { x: Math.round(options.position.x), y: Math.round(options.position.y) }
      : { x: Math.round(info.point.x + 16), y: Math.round(info.point.y + 16) }
    const payload = {
      pinId,
      type: 'image',
      imagePath: tempPath,
      text: '',
      displayScaleFactor: info.scaleFactor,
      maxWidth: Math.max(200, Math.round(info.workArea.width * 0.9)),
      maxHeight: Math.max(200, Math.round(info.workArea.height * 0.9))
    }
    try {
      return await createPinWindow(pinId, payload, {
        type: 'image',
        text: '',
        sourcePath: tempPath,
        initialX: initial.x,
        initialY: initial.y,
        workArea: info.workArea
      })
    } catch (e) {
      safeRemove(tempPath)
      throw e
    }
  }

  async function createPinFromText(text, options = {}) {
    ensurePinsVisible()
    const pinId = genId('pin')
    const info = getCursorDisplayInfo()
    const initial = options.position && Number.isFinite(options.position.x) && Number.isFinite(options.position.y)
      ? { x: Math.round(options.position.x), y: Math.round(options.position.y) }
      : { x: Math.round(info.point.x + 16), y: Math.round(info.point.y + 16) }
    const payload = {
      pinId,
      type: 'text',
      imagePath: '',
      text: String(text || ''),
      displayScaleFactor: info.scaleFactor,
      maxWidth: Math.max(240, Math.round(info.workArea.width * 0.8)),
      maxHeight: Math.max(160, Math.round(info.workArea.height * 0.8))
    }
    return await createPinWindow(pinId, payload, {
      type: 'text',
      text: String(text || ''),
      sourcePath: '',
      initialX: initial.x,
      initialY: initial.y,
      workArea: info.workArea
    })
  }

  async function pinClipboard(options = {}) {
    const hideMain = !!options.hideMain
    let hidden = false
    if (hideMain) {
      try {
        hidden = !!utools.hideMainWindow()
      } catch (e) {}
      if (hidden) await sleep(120)
    }
    const restoreIfNeeded = () => {
      if (hidden) {
        try { utools.showMainWindow() } catch (e) {}
      }
    }
    try {
      let image = null
      try {
        image = clipboard.readImage()
      } catch (e) {
        image = null
      }
      if (image && !image.isEmpty()) {
        const size = image.getSize()
        const tempDir = getPinTempDir()
        const sourceTemp = path.join(tempDir, 'clip-' + genId('c') + '.png')
        fs.writeFileSync(sourceTemp, image.toPNG())
        try {
          await createPinFromImageFile(sourceTemp, { width: size.width, height: size.height })
        } finally {
          safeRemove(sourceTemp)
        }
        return { success: true, type: 'image' }
      }
      let text = ''
      try {
        text = clipboard.readText() || ''
      } catch (e) {
        text = ''
      }
      if (text && text.trim()) {
        await createPinFromText(text)
        return { success: true, type: 'text' }
      }
      restoreIfNeeded()
      return { success: false, message: '剪贴板中没有可贴图的图片或文字' }
    } catch (error) {
      restoreIfNeeded()
      return { success: false, message: '贴图失败：' + (error && error.message ? error.message : String(error)) }
    }
  }

  async function hideMainForPin(hideMain) {
    if (!hideMain) return { restore() {} }
    let hidden = false
    try {
      hidden = !!utools.hideMainWindow()
    } catch (e) {}
    if (hidden) await sleep(120)
    return {
      restore() {
        if (hidden) {
          try { utools.showMainWindow() } catch (e) {}
        }
      }
    }
  }

  async function pinText(options = {}) {
    const text = String(options && options.text !== undefined && options.text !== null ? options.text : '')
    const hiddenState = await hideMainForPin(!!(options && options.hideMain))
    if (!text.trim()) {
      hiddenState.restore()
      return { success: false, message: '没有可贴图的文字' }
    }
    try {
      await createPinFromText(text)
      return { success: true, type: 'text' }
    } catch (error) {
      hiddenState.restore()
      return { success: false, message: '贴图失败：' + (error && error.message ? error.message : String(error)) }
    }
  }

  async function pinImageData(options = {}) {
    const dataUrl = options && typeof options.dataUrl === 'string' ? options.dataUrl : ''
    const hiddenState = await hideMainForPin(!!(options && options.hideMain))
    if (!dataUrl.startsWith('data:image/')) {
      hiddenState.restore()
      return { success: false, message: '无效的图片数据' }
    }
    let image = null
    try {
      image = nativeImage.createFromDataURL(dataUrl)
    } catch (e) {
      image = null
    }
    if (!image || image.isEmpty()) {
      hiddenState.restore()
      return { success: false, message: '无法识别图片内容' }
    }
    try {
      const size = image.getSize()
      const tempDir = getPinTempDir()
      const sourceTemp = path.join(tempDir, 'match-' + genId('c') + '.png')
      fs.writeFileSync(sourceTemp, image.toPNG())
      try {
        await createPinFromImageFile(sourceTemp, { width: size.width, height: size.height })
      } finally {
        safeRemove(sourceTemp)
      }
      return { success: true, type: 'image' }
    } catch (error) {
      hiddenState.restore()
      return { success: false, message: '贴图失败：' + (error && error.message ? error.message : String(error)) }
    }
  }

  // ---------------------------------------------------------------
  // 截图流程
  // ---------------------------------------------------------------

  let captureSession = null
  let captureStarting = false
  let captureHelperPath = ''
  let captureHelperType = 'exe'
  // 遮罩窗口池：每个显示器常驻一个已加载页面的隐藏窗口，避免每次截图重新创建窗口和加载页面
  const overlayPool = new Map()

  function isWinUsable(win) {
    if (!win) return false
    try {
      if (typeof win.isDestroyed === 'function' && win.isDestroyed()) return false
    } catch (e) {
      return false
    }
    return true
  }

  function getDisplayKey(display) {
    if (display && display.id !== undefined && display.id !== null) return String(display.id)
    if (display && display.bounds) {
      const b = display.bounds
      return [b.x, b.y, b.width, b.height].join(',')
    }
    return 'primary'
  }

  function createPooledOverlayWindow(display) {
    const bounds = (display && display.bounds) || { x: 0, y: 0, width: 0, height: 0 }
    const overlayId = genId('ov')
    let win = null
    try {
      win = utools.createBrowserWindow('capture/index.html?overlayId=' + encodeURIComponent(overlayId), {
        show: false,
        title: 'DevClaw 截图',
        x: bounds.x,
        y: bounds.y,
        width: bounds.width,
        height: bounds.height,
        frame: false,
        transparent: true,
        backgroundColor: 'rgba(0, 0, 0, 0.01)',
        resizable: false,
        movable: false,
        minimizable: false,
        maximizable: false,
        fullscreenable: false,
        skipTaskbar: true,
        alwaysOnTop: false,
        roundedCorners: false,
        hasShadow: false,
        enableLargerThanScreen: true,
        webPreferences: { preload: 'capture_preload.js' }
      })
    } catch (e) {
      console.error('[DevClaw] 预热截图窗口失败:', e)
    }
    if (!win) return null
    const key = getDisplayKey(display)
    const pooled = { overlayId, win, displayId: display ? display.id : null, key }
    overlayPool.set(key, pooled)
    return pooled
  }

  function getOrCreatePooledOverlay(display) {
    const key = getDisplayKey(display)
    let pooled = overlayPool.get(key)
    if (pooled && !isWinUsable(pooled.win)) {
      overlayPool.delete(key)
      pooled = null
    }
    if (!pooled) pooled = createPooledOverlayWindow(display)
    return pooled || null
  }

  function releaseOverlayWindow(entry) {
    if (!entry) return
    if (entry.readyTimer) {
      clearTimeout(entry.readyTimer)
      entry.readyTimer = null
    }
    const win = entry.win
    if (entry.pooled) {
      if (!isWinUsable(win)) {
        if (entry.displayKey) {
          const pooled = overlayPool.get(entry.displayKey)
          if (pooled && pooled.win === win) overlayPool.delete(entry.displayKey)
        }
        return
      }
      try { win.setAlwaysOnTop(false) } catch (e) {}
      try { win.hide() } catch (e) {}
      try { win.webContents.send('devclaw-capture:init', { resetOnly: true }) } catch (e) {}
      return
    }
    try {
      if (isWinUsable(win)) win.close()
    } catch (e) {}
  }

  function warmupCaptureDisplays() {
    prewarmCaptureHelper()
    let displays = []
    try {
      displays = utools.getAllDisplays ? utools.getAllDisplays() : []
    } catch (e) {
      displays = []
    }
    const list = Array.isArray(displays) ? displays : []
    const aliveKeys = new Set()
    list.forEach(display => {
      if (!display) return
      const key = getDisplayKey(display)
      aliveKeys.add(key)
      const existing = overlayPool.get(key)
      if (existing && isWinUsable(existing.win)) return
      if (existing) overlayPool.delete(key)
      const pooled = createPooledOverlayWindow(display)
      if (pooled && display.bounds) {
        try { pooled.win.setBounds(display.bounds) } catch (e) {}
      }
    })
    if (list.length) {
      Array.from(overlayPool.keys()).forEach(key => {
        if (aliveKeys.has(key)) return
        const pooled = overlayPool.get(key)
        overlayPool.delete(key)
        try {
          if (pooled && isWinUsable(pooled.win)) pooled.win.close()
        } catch (e) {}
      })
    }
    return { success: true, count: overlayPool.size }
  }

  function pruneCaptureSession() {
    const session = captureSession
    if (!session) return
    for (const [id, entry] of Array.from(session.overlays.entries())) {
      let dead = false
      try {
        dead = !entry.win || (typeof entry.win.isDestroyed === 'function' && entry.win.isDestroyed())
      } catch (e) {
        dead = true
      }
      if (dead) {
        if (entry.readyTimer) clearTimeout(entry.readyTimer)
        session.overlays.delete(id)
        if (entry.pooled && entry.displayKey) {
          const pooled = overlayPool.get(entry.displayKey)
          if (pooled && pooled.win === entry.win) overlayPool.delete(entry.displayKey)
        }
      }
    }
    if (session.overlays.size === 0) {
      captureSession = null
      finishHiddenWindows(session.hideState, !!session.fromPanel && getSettings().returnAfterCapture)
    }
  }

  function getCaptureHelperPaths() {
    const binDir = path.join(getDataRoot(), 'bin')
    const csPath = path.join(__dirname, 'capture_screen.cs')
    const ps1Path = path.join(__dirname, 'capture_screen.ps1')
    let hash = 'v1'
    try {
      if (fs.existsSync(csPath)) {
        hash = crypto.createHash('md5').update(fs.readFileSync(csPath)).digest('hex').slice(0, 8)
      }
    } catch (e) {}
    return {
      binDir,
      csPath,
      ps1Path,
      exePath: path.join(binDir, 'devclaw-screen-' + hash + '.exe')
    }
  }

  function resolveCscExe() {
    const systemRoot = process.env.SystemRoot || process.env.windir || 'C:\\Windows'
    const candidates = [
      path.join(systemRoot, 'Microsoft.NET', 'Framework64', 'v4.0.30319', 'csc.exe'),
      path.join(systemRoot, 'Microsoft.NET', 'Framework', 'v4.0.30319', 'csc.exe')
    ]
    for (const candidate of candidates) {
      try {
        if (fs.existsSync(candidate)) return candidate
      } catch (e) {}
    }
    return ''
  }

  function ensureCaptureHelper() {
    if (captureHelperPath) {
      try {
        if (fs.existsSync(captureHelperPath)) return { type: captureHelperType, path: captureHelperPath }
      } catch (e) {}
      captureHelperPath = ''
    }
    const paths = getCaptureHelperPaths()
    try {
      if (fs.existsSync(paths.exePath) && fs.statSync(paths.exePath).size > 0) {
        captureHelperPath = paths.exePath
        captureHelperType = 'exe'
        return { type: 'exe', path: paths.exePath }
      }
    } catch (e) {}
    try {
      const csc = resolveCscExe()
      if (csc && fs.existsSync(paths.csPath)) {
        fs.mkdirSync(paths.binDir, { recursive: true })
        const tmpExe = paths.exePath + '.' + process.pid + '.sync.exe'
        try { if (fs.existsSync(tmpExe)) fs.unlinkSync(tmpExe) } catch (e) {}
        execFileSync(csc, [
          '/nologo',
          '/target:exe',
          '/optimize+',
          '/out:' + tmpExe,
          '/r:System.Drawing.dll',
          paths.csPath
        ], {
          windowsHide: true,
          timeout: 20000,
          encoding: 'buffer'
        })
        if (fs.existsSync(tmpExe) && fs.statSync(tmpExe).size > 0) {
          try {
            fs.renameSync(tmpExe, paths.exePath)
          } catch (e) {
            try { if (!fs.existsSync(paths.exePath)) fs.copyFileSync(tmpExe, paths.exePath) } catch (err) {}
            try { fs.unlinkSync(tmpExe) } catch (err) {}
          }
        }
        if (fs.existsSync(paths.exePath) && fs.statSync(paths.exePath).size > 0) {
          captureHelperPath = paths.exePath
          captureHelperType = 'exe'
          return { type: 'exe', path: paths.exePath }
        }
      }
    } catch (e) {
      console.error('[DevClaw] 编译屏幕截图辅助程序失败:', e && e.message ? e.message : e)
    }
    try {
      if (fs.existsSync(paths.ps1Path)) {
        captureHelperPath = paths.ps1Path
        captureHelperType = 'ps1'
        return { type: 'ps1', path: paths.ps1Path }
      }
    } catch (e) {}
    throw new Error('缺少屏幕截图辅助程序')
  }

  function parseCaptureHelperOutput(output) {
    const text = Buffer.isBuffer(output) ? output.toString('utf8') : String(output || '')
    const start = text.indexOf('{')
    if (start !== -1) {
      try {
        const obj = JSON.parse(text.slice(start))
        if (obj && Array.isArray(obj.monitors)) return { hidden: Number(obj.hidden) || 0, monitors: obj.monitors }
      } catch (e) {}
    }
    const arrStart = text.indexOf('[')
    const arrEnd = text.lastIndexOf(']')
    if (arrStart !== -1 && arrEnd !== -1 && arrEnd > arrStart) {
      try {
        const parsed = JSON.parse(text.slice(arrStart, arrEnd + 1))
        if (Array.isArray(parsed)) return { hidden: 0, monitors: parsed }
      } catch (e) {}
    }
    throw new Error('截图程序输出解析失败')
  }

  let helperServer = null

  function startHelperServer() {
    if (os.platform() !== 'win32') return null
    if (helperServer && helperServer.child && !helperServer.child.killed) return helperServer
    try {
      const helper = ensureCaptureHelper()
      if (helper.type !== 'exe') return null
      const child = spawn(helper.path, ['serve'], {
        windowsHide: true,
        stdio: ['pipe', 'pipe', 'pipe']
      })
      const server = { child, buffer: '', nextId: 1, pending: new Map() }
      child.stdout.on('data', (chunk) => {
        server.buffer += chunk.toString('utf8')
        let idx
        while ((idx = server.buffer.indexOf('\n')) !== -1) {
          const line = server.buffer.slice(0, idx).replace(/\r$/, '')
          server.buffer = server.buffer.slice(idx + 1)
          if (!line) continue
          const tab = line.indexOf('\t')
          const id = tab !== -1 ? line.slice(0, tab) : ''
          const body = tab !== -1 ? line.slice(tab + 1) : line
          const pending = server.pending.get(id)
          if (pending) {
            server.pending.delete(id)
            clearTimeout(pending.timer)
            pending.resolve(body)
          }
        }
      })
      child.stderr.on('data', () => {})
      const cleanup = () => {
        if (helperServer === server) helperServer = null
        server.pending.forEach(item => {
          clearTimeout(item.timer)
          item.reject(new Error('截图辅助服务已退出'))
        })
        server.pending.clear()
      }
      child.on('exit', cleanup)
      child.on('error', cleanup)
      try { child.stdin.on('error', () => {}) } catch (e) {}
      helperServer = server
      // 预热一次，触发 .NET 进程启动与 JIT，避免首次截图额外耗时
      runHelperServerCommand('ping', [], 3000).catch(() => {})
      return server
    } catch (e) {
      console.error('[DevClaw] 启动截图辅助服务失败:', e && e.message ? e.message : e)
      return null
    }
  }

  function runHelperServerCommand(mode, args, timeoutMs = 8000) {
    const server = startHelperServer()
    if (!server) return Promise.reject(new Error('截图辅助服务不可用'))
    const id = String(server.nextId++)
    const commandArgs = [mode].concat((args || []).map(a => String(a == null ? '' : a)))
    const line = id + '\t' + commandArgs.join('\t') + '\n'
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        server.pending.delete(id)
        reject(new Error('截图辅助服务响应超时'))
      }, timeoutMs)
      server.pending.set(id, { resolve, reject, timer })
      try {
        server.child.stdin.write(line)
      } catch (e) {
        server.pending.delete(id)
        clearTimeout(timer)
        reject(e)
      }
    })
  }

  let helperPrewarming = false

  function prewarmCaptureHelper() {
    if (os.platform() !== 'win32') return
    try {
      const paths = getCaptureHelperPaths()
      if (fs.existsSync(paths.exePath) && fs.statSync(paths.exePath).size > 0) {
        startHelperServer()
        return
      }
      if (helperPrewarming) return
      const csc = resolveCscExe()
      if (!csc || !fs.existsSync(paths.csPath)) return
      fs.mkdirSync(paths.binDir, { recursive: true })
      const tmpExe = paths.exePath + '.' + process.pid + '.warm.exe'
      helperPrewarming = true
      execFile(csc, [
        '/nologo',
        '/target:exe',
        '/optimize+',
        '/out:' + tmpExe,
        '/r:System.Drawing.dll',
        paths.csPath
      ], { windowsHide: true, timeout: 20000 }, (err) => {
        helperPrewarming = false
        try {
          if (!err && fs.existsSync(tmpExe) && fs.statSync(tmpExe).size > 0) {
            try {
              fs.renameSync(tmpExe, paths.exePath)
            } catch (e) {
              try { if (!fs.existsSync(paths.exePath)) fs.copyFileSync(tmpExe, paths.exePath) } catch (err2) {}
              try { fs.unlinkSync(tmpExe) } catch (err2) {}
            }
            captureHelperPath = paths.exePath
            captureHelperType = 'exe'
            prewarmCaptureHelper()
          } else {
            try { fs.unlinkSync(tmpExe) } catch (e) {}
          }
        } catch (e) {}
      })
    } catch (e) {
      helperPrewarming = false
    }
  }

  function getPowerShellExe() {
    const systemRoot = process.env.SystemRoot || process.env.windir || 'C:\\Windows'
    const candidate = path.join(systemRoot, 'System32', 'WindowsPowerShell', 'v1.0', 'powershell.exe')
    try {
      if (fs.existsSync(candidate)) return candidate
    } catch (e) {}
    return 'powershell.exe'
  }

  function runWindowControlMode(mode, title, processName) {
    if (os.platform() !== 'win32') return false
    try {
      const helper = ensureCaptureHelper()
      let stdout
      if (helper.type === 'exe') {
        stdout = execFileSync(helper.path, [mode, title, processName], {
          windowsHide: true,
          timeout: 5000,
          encoding: 'buffer'
        })
      } else {
        stdout = execFileSync(getPowerShellExe(), [
          '-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', helper.path,
          '-Mode', mode, '-HideTitle', title, '-ProcessName', processName
        ], {
          windowsHide: true,
          timeout: 6000,
          encoding: 'buffer'
        })
      }
      const text = Buffer.isBuffer(stdout) ? stdout.toString('utf8') : String(stdout || '')
      const match = text.match(/\{\s*"(?:hidden|restored)"\s*:\s*(\d+)\s*\}/)
      return !!(match && Number(match[1]) > 0)
    } catch (e) {
      console.error('[DevClaw] 窗口隐藏/恢复操作失败:', e && e.message ? e.message : e)
      return false
    }
  }

  function hideDetachedPluginWindow() {
    return runWindowControlMode('hide', PLUGIN_WINDOW_TITLE, UTools_PROCESS_NAME)
  }

  function restoreDetachedPluginWindow() {
    if (os.platform() !== 'win32') return
    try {
      if (helperServer && helperServer.child && !helperServer.child.killed) {
        runHelperServerCommand('restore', [PLUGIN_WINDOW_TITLE, UTools_PROCESS_NAME], 3000).catch(() => {
          runWindowControlMode('restore', PLUGIN_WINDOW_TITLE, UTools_PROCESS_NAME)
        })
      } else {
        runWindowControlMode('restore', PLUGIN_WINDOW_TITLE, UTools_PROCESS_NAME)
      }
    } catch (e) {}
  }

  async function hideWindowForColorPick() {
    const state = { hiddenMain: false, hiddenDetached: false }
    try {
      state.hiddenMain = !!utools.hideMainWindow()
    } catch (e) {}
    if (!state.hiddenMain && os.platform() === 'win32') {
      prewarmCaptureHelper()
      try {
        const body = await runHelperServerCommand('hide', [PLUGIN_WINDOW_TITLE, UTools_PROCESS_NAME, '0'], 3000)
        const match = String(body || '').match(/"hidden"\s*:\s*(\d+)/)
        state.hiddenDetached = !!(match && Number(match[1]) > 0)
      } catch (e) {
        try {
          state.hiddenDetached = hideDetachedPluginWindow()
        } catch (err) {}
      }
    }
    return state
  }

  async function restoreWindowAfterColorPick(state) {
    if (!state) return
    if (state.hiddenDetached) {
      try {
        await runHelperServerCommand('restore', [PLUGIN_WINDOW_TITLE, UTools_PROCESS_NAME], 3000)
      } catch (e) {
        try { runWindowControlMode('restore', PLUGIN_WINDOW_TITLE, UTools_PROCESS_NAME) } catch (err) {}
      }
    }
    if (state.hiddenMain) {
      try {
        if (utools.showMainWindow) utools.showMainWindow()
      } catch (e) {}
    }
  }

  function hideBeforeCapture(hideWindowOnCapture) {
    const state = { hiddenMain: false, hiddenDetached: false, hideDetachedPending: false }
    if (!hideWindowOnCapture) return state
    try {
      state.hiddenMain = !!utools.hideMainWindow()
    } catch (e) {}
    if (!state.hiddenMain) state.hideDetachedPending = true
    return state
  }

  function finishHiddenWindows(state, restoreMain) {
    if (!state) return
    if (state.hiddenDetached || state.hideDetachedPending) {
      state.hiddenDetached = false
      state.hideDetachedPending = false
      restoreDetachedPluginWindow()
    }
    if (restoreMain && state.hiddenMain) {
      state.hiddenMain = false
      restoreMainWindow()
    }
  }

  async function captureScreensWithHelper(options = {}) {
    if (os.platform() !== 'win32') throw new Error('当前系统仅支持 Windows 截图')
    const captureDir = path.join(getOverlayTempDir(), 'cap-' + genId('c'))
    fs.mkdirSync(captureDir, { recursive: true })
    const hideTitle = options.hideTitle || ''
    const processName = options.processName || ''
    const sleepMs = Number.isFinite(options.sleepMs) ? Math.max(0, Math.round(options.sleepMs)) : 0
    try {
      let responseText = ''
      let fallbackHidden = 0
      try {
        responseText = await runHelperServerCommand('capture', [
          captureDir,
          hideTitle || '-',
          processName || '-',
          String(sleepMs)
        ], 10000)
      } catch (serverError) {
        console.error('[DevClaw] 截图辅助服务执行失败，改用单次执行:', serverError && serverError.message ? serverError.message : serverError)
        const helper = ensureCaptureHelper()
        let stdout
        if (helper.type === 'exe') {
          stdout = execFileSync(helper.path, ['capture', captureDir, hideTitle || '-', processName || '-', String(sleepMs)], {
            windowsHide: true,
            timeout: 12000,
            encoding: 'buffer'
          })
        } else {
          if (hideTitle) {
            if (runWindowControlMode('hide', hideTitle, processName)) fallbackHidden = 1
            if (sleepMs > 0) await sleep(sleepMs)
          } else if (sleepMs > 0) {
            await sleep(sleepMs)
          }
          stdout = execFileSync(getPowerShellExe(), [
            '-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', helper.path,
            '-Mode', 'capture', '-OutputDir', captureDir
          ], {
            windowsHide: true,
            timeout: 15000,
            encoding: 'buffer'
          })
        }
        responseText = Buffer.isBuffer(stdout) ? stdout.toString('utf8') : String(stdout || '')
      }
      const parsed = parseCaptureHelperOutput(responseText)
      if (!parsed.hidden && fallbackHidden) parsed.hidden = fallbackHidden
      const shots = []
      parsed.monitors.forEach(item => {
        if (!item || !item.file) return
        try {
          if (!fs.existsSync(item.file)) return
          const buf = fs.readFileSync(item.file)
          if (!buf.length) return
          shots.push({
            x: Number(item.x) || 0,
            y: Number(item.y) || 0,
            width: Number(item.width) || 0,
            height: Number(item.height) || 0,
            primary: !!item.primary,
            dataUrl: 'data:image/png;base64,' + buf.toString('base64')
          })
        } catch (e) {}
      })
      if (!shots.length) throw new Error('未获取到屏幕画面')
      return { hidden: parsed.hidden || 0, shots }
    } finally {
      try {
        fs.rmSync(captureDir, { recursive: true, force: true })
      } catch (e) {}
    }
  }

  function matchShotsToDisplays(displays, shots) {
    const matched = []
    const used = new Set()
    ;(displays || []).forEach(display => {
      const bounds = display && display.bounds ? display.bounds : { x: 0, y: 0, width: 0, height: 0 }
      const sf = (display && display.scaleFactor) || 1
      const expW = Math.round(bounds.width * sf)
      const expH = Math.round(bounds.height * sf)
      const displayPrimary = bounds.x === 0 && bounds.y === 0
      let bestIdx = -1
      let bestScore = Infinity
      shots.forEach((shot, idx) => {
        if (used.has(idx)) return
        const sizeDiff = Math.abs(shot.width - expW) + Math.abs(shot.height - expH)
        if (sizeDiff > 1200) return
        const primaryPenalty = (!!shot.primary === displayPrimary) ? 0 : 5000
        const score = sizeDiff + primaryPenalty
        if (score < bestScore) {
          bestScore = score
          bestIdx = idx
        }
      })
      if (bestIdx !== -1) {
        used.add(bestIdx)
        matched.push({
          display,
          dataUrl: shots[bestIdx].dataUrl,
          width: shots[bestIdx].width,
          height: shots[bestIdx].height
        })
      }
    })
    const remainingShots = shots.filter((s, idx) => !used.has(idx))
    if (remainingShots.length) {
      const unmatched = (displays || []).filter(d => !matched.some(m => m.display && d && m.display.id === d.id))
      const sortByPos = (a, b) => {
        const ax = a && a.bounds ? a.bounds.x : 0
        const bx = b && b.bounds ? b.bounds.x : 0
        const ay = a && a.bounds ? a.bounds.y : 0
        const by = b && b.bounds ? b.bounds.y : 0
        return (ax - bx) || (ay - by)
      }
      unmatched.sort(sortByPos)
      const sortedShots = remainingShots.slice().sort((a, b) => (a.x - b.x) || (a.y - b.y))
      unmatched.forEach((display, i) => {
        if (i >= sortedShots.length) return
        const shot = sortedShots[i]
        matched.push({ display, dataUrl: shot.dataUrl, width: shot.width, height: shot.height })
      })
    }
    return matched
  }

  async function captureDisplaysCompat(state) {
    const hidePending = !!(state && state.hideDetachedPending)
    if (typeof utools.captureDisplay === 'function') {
      try {
        if (hidePending) {
          const hidden = hideDetachedPluginWindow()
          if (hidden) state.hiddenDetached = true
          state.hideDetachedPending = false
        }
        if (state && (state.hiddenMain || state.hiddenDetached)) {
          await sleep(state.hiddenDetached ? 80 : 100)
        }
        const list = await utools.captureDisplay()
        if (Array.isArray(list) && list.length) {
          const results = []
          list.forEach(item => {
            if (!item || !item.display || !item.image) return
            const size = item.image.getSize ? item.image.getSize() : { width: 0, height: 0 }
            const dataUrl = item.image.toDataURL()
            if (dataUrl) {
              results.push({
                display: item.display,
                dataUrl,
                width: size.width,
                height: size.height
              })
            }
          })
          if (results.length) return results
        }
      } catch (e) {
        console.error('[DevClaw] captureDisplay 失败，尝试兼容截图:', e && e.message ? e.message : e)
      }
    }
    const displays = utools.getAllDisplays ? utools.getAllDisplays() : []
    const useHide = hidePending || !!(state && state.hideDetachedPending)
    const sleepMs = useHide ? 60 : (state && (state.hiddenMain || state.hiddenDetached) ? 80 : 0)
    const captureResult = await captureScreensWithHelper({
      hideTitle: useHide ? PLUGIN_WINDOW_TITLE : '',
      processName: useHide ? UTools_PROCESS_NAME : '',
      sleepMs
    })
    if (state) {
      if (captureResult.hidden > 0) state.hiddenDetached = true
      if (useHide) state.hideDetachedPending = false
    }
    const shots = captureResult.shots
    let matched = matchShotsToDisplays(displays || [], shots)
    if (!matched.length) {
      const cursor = utools.getCursorScreenPoint ? utools.getCursorScreenPoint() : { x: 0, y: 0 }
      let target = null
      try {
        if (utools.getDisplayNearestPoint) target = utools.getDisplayNearestPoint(cursor)
      } catch (e) {}
      if (!target && displays && displays.length) target = displays[0]
      if (target && shots.length) {
        matched = [{
          display: target,
          dataUrl: shots[0].dataUrl,
          width: shots[0].width,
          height: shots[0].height
        }]
      }
    }
    if (!matched.length) throw new Error('未获取到屏幕画面')
    return matched
  }

  function restoreMainWindow() {
    try {
      if (utools.showMainWindow) utools.showMainWindow()
    } catch (e) {}
  }

  function showOverlay(entry) {
    if (!entry || entry.shown || !entry.win) return
    try {
      if (entry.win.isDestroyed()) return
    } catch (e) {
      return
    }
    entry.shown = true
    if (entry.readyTimer) {
      clearTimeout(entry.readyTimer)
      entry.readyTimer = null
    }
    try {
      entry.win.setBounds(entry.bounds)
      entry.win.setAlwaysOnTop(true, 'screen-saver')
      if (entry.isPrimary) {
        entry.win.show()
        if (entry.win.focus) entry.win.focus()
        if (entry.win.focusOnWebView) entry.win.focusOnWebView()
      } else if (entry.win.showInactive) {
        entry.win.showInactive()
      } else {
        entry.win.show()
      }
    } catch (e) {
      console.error('[DevClaw] 显示截图窗口失败:', e)
    }
  }

  function setSessionAlwaysOnTop(session, flag) {
    if (!session) return
    session.overlays.forEach(entry => {
      try {
        if (!entry.win || entry.win.isDestroyed()) return
        if (flag) entry.win.setAlwaysOnTop(true, 'screen-saver')
        else entry.win.setAlwaysOnTop(false)
      } catch (e) {}
    })
  }

  function endCaptureSession(session, options = {}) {
    if (!session) return
    session.overlays.forEach(entry => {
      releaseOverlayWindow(entry)
    })
    session.overlays.clear()
    if (captureSession === session) captureSession = null
    finishHiddenWindows(session.hideState, !!options.restoreMain)
  }

  async function finalizeResult(opts) {
    const { action, imagePath, width, height, fromPanel, pinX, pinY, hideState, savePath } = opts
    const settings = getSettings()
    try {
      await addHistoryEntry(imagePath, width, height, action === 'save' ? savePath : '')
    } catch (e) {
      console.error('[DevClaw] 写入截图历史失败:', e)
    }
    const shouldAutoPin = settings.autoPin && (action === 'copy' || action === 'save')
    if (action === 'copy') {
      try {
        utools.copyImage(imagePath)
      } catch (e) {
        try {
          clipboard.writeImage(nativeImage.createFromPath(imagePath))
        } catch (err) {
          console.error('[DevClaw] 复制图片失败:', err)
        }
      }
      if (settings.notifyOnCopy) {
        try { utools.showNotification(shouldAutoPin ? '截图已复制到剪贴板，已置顶显示' : '截图已复制到剪贴板') } catch (e) {}
      }
    } else if (action === 'save') {
      if (settings.notifyOnCopy) {
        try { utools.showNotification(shouldAutoPin ? '截图已保存，已置顶显示' : '截图已保存') } catch (e) {}
      }
    }
    if (action === 'pin' || shouldAutoPin) {
      try {
        await createPinFromImageFile(imagePath, {
          width,
          height,
          position: (Number.isFinite(pinX) && Number.isFinite(pinY)) ? { x: pinX, y: pinY } : null
        })
      } catch (e) {
        console.error('[DevClaw] 创建贴图失败:', e)
        try { utools.showNotification('置顶贴图失败：' + (e && e.message ? e.message : String(e))) } catch (err) {}
      }
    }
    const session = captureSession
    if (session) {
      endCaptureSession(session, { restoreMain: !!fromPanel && settings.returnAfterCapture })
    } else {
      finishHiddenWindows(hideState, !!fromPanel && settings.returnAfterCapture)
    }
  }

  async function startFullCapture(from) {
    const settings = getSettings()
    const hideState = hideBeforeCapture(settings.hideWindowOnCapture)
    try {
      const captures = await captureDisplaysCompat(hideState)
      if (!captures || !captures.length) throw new Error('未获取到屏幕画面')
      const cursor = utools.getCursorScreenPoint ? utools.getCursorScreenPoint() : { x: 0, y: 0 }
      const target = utools.getDisplayNearestPoint ? utools.getDisplayNearestPoint(cursor) : null
      const chosen = captures.find(c => c && c.display && target && c.display.id === target.id) || captures[0]
      if (!chosen || !chosen.dataUrl) throw new Error('屏幕画面为空')
      const base64 = chosen.dataUrl.slice(chosen.dataUrl.indexOf(',') + 1)
      const tempPath = writeTempResult(Buffer.from(base64, 'base64'))
      await finalizeResult({
        action: 'copy',
        imagePath: tempPath,
        width: chosen.width,
        height: chosen.height,
        fromPanel: from === 'panel',
        hideState
      })
      removeFile(tempPath)
      return { success: true }
    } catch (error) {
      finishHiddenWindows(hideState, true)
      return { success: false, message: '全屏截图失败：' + (error && error.message ? error.message : String(error)) }
    }
  }

  async function startRegionCapture(from) {
    const settings = getSettings()
    const hideState = hideBeforeCapture(settings.hideWindowOnCapture)

    let captures
    try {
      captures = await captureDisplaysCompat(hideState)
      if (!captures || !captures.length) throw new Error('未获取到屏幕画面')
    } catch (error) {
      finishHiddenWindows(hideState, true)
      return { success: false, message: '截取屏幕失败：' + (error && error.message ? error.message : String(error)) }
    }

    const cursor = utools.getCursorScreenPoint ? utools.getCursorScreenPoint() : { x: 0, y: 0 }
    let nearest = null
    try {
      if (utools.getDisplayNearestPoint) nearest = utools.getDisplayNearestPoint(cursor)
    } catch (e) {}
    const session = {
      id: genId('sess'),
      fromPanel: from === 'panel',
      overlays: new Map(),
      processing: false,
      hideState
    }
    captureSession = session

    try {
      for (const cap of captures) {
        if (!cap || !cap.display || !cap.dataUrl) continue
        const display = cap.display
        const bounds = display.bounds
        const isPrimary = !!(nearest && display.id === nearest.id)
        const pooled = getOrCreatePooledOverlay(display)
        if (!pooled) continue
        const win = pooled.win
        const overlayId = pooled.overlayId
        const displayKey = getDisplayKey(display)
        if (captureSession !== session) break
        try { win.setBounds(bounds) } catch (e) {}
        const initPayload = {
          overlayId,
          sessionId: session.id,
          displayId: display.id,
          displayBounds: {
            x: bounds.x,
            y: bounds.y,
            width: bounds.width,
            height: bounds.height
          },
          scaleFactor: display.scaleFactor || 1,
          isPrimary,
          cursorScreen: cursor,
          dataUrl: cap.dataUrl
        }
        const entry = {
          win,
          bounds,
          overlayId,
          displayKey,
          pooled: true,
          displayId: display.id,
          isPrimary,
          shown: false,
          closed: false,
          readyTimer: null,
          initPayload
        }
        session.overlays.set(overlayId, entry)
        try {
          win.webContents.send('devclaw-capture:init', initPayload)
        } catch (e) {
          console.error('[DevClaw] 发送截图数据失败:', e)
        }
        entry.readyTimer = setTimeout(() => {
          const current = session.overlays.get(overlayId)
          if (current && !current.shown) showOverlay(current)
        }, 1200)
      }
      if (session.overlays.size === 0) {
        throw new Error('创建截图窗口失败')
      }
      return { success: true }
    } catch (error) {
      endCaptureSession(session, { restoreMain: true })
      return { success: false, message: '截图失败：' + (error && error.message ? error.message : String(error)) }
    }
  }

  async function startCapture(options = {}) {
    const mode = options.mode === 'full' ? 'full' : 'region'
    const from = options.from === 'command' ? 'command' : 'panel'
    if (captureSession) pruneCaptureSession()
    if (captureSession || captureStarting) {
      return { success: false, message: '当前已有截图任务进行中', silent: true }
    }
    captureStarting = true
    try {
      if (mode === 'full') return await startFullCapture(from)
      return await startRegionCapture(from)
    } finally {
      captureStarting = false
    }
  }

  function findPin(pinId) {
    if (!pinId) return null
    return pins.get(pinId) || null
  }

  async function handlePinAction(pin, actionType) {
    if (!pin || pin.closed) return
    try {
      if (actionType === 'copy') {
        if (pin.type === 'image') {
          try {
            utools.copyImage(pin.sourcePath)
          } catch (e) {
            clipboard.writeImage(nativeImage.createFromPath(pin.sourcePath))
          }
        } else {
          utools.copyText(pin.text)
        }
        sendPinToast(pin, '已复制')
      } else if (actionType === 'save') {
        try {
          if (pin.win && !pin.win.isDestroyed()) pin.win.setAlwaysOnTop(false)
        } catch (e) {}
        try {
          if (pin.type === 'image') {
            const result = await saveImageWithDialog(pin.sourcePath, pin.width, pin.height)
            if (result && result.success) {
              sendPinToast(pin, '已保存')
            } else if (result && !result.canceled) {
              sendPinToast(pin, '保存失败')
            }
          } else {
            const dir = getEffectiveSaveDir(getSettings())
            let savePath = utools.showSaveDialog({
              title: '保存文本',
              defaultPath: path.join(dir, buildFilename('txt')),
              filters: [{ name: '文本文件', extensions: ['txt'] }]
            })
            if (savePath) {
              if (!path.extname(savePath)) savePath += '.txt'
              fs.writeFileSync(savePath, pin.text, 'utf8')
              sendPinToast(pin, '已保存')
            }
          }
        } finally {
          try {
            if (pin.win && !pin.win.isDestroyed()) {
              pin.win.setAlwaysOnTop(true, 'screen-saver')
              if (pin.win.focusOnWebView) pin.win.focusOnWebView()
            }
          } catch (e) {}
        }
      } else if (actionType === 'close') {
        closePin(pin.pinId)
      }
    } catch (e) {
      sendPinToast(pin, '操作失败')
      console.error('[DevClaw] 贴图操作失败:', e)
    }
  }

  // ---------------------------------------------------------------
  // 历史记录操作
  // ---------------------------------------------------------------

  async function handleCopyHistory(id) {
    const filePath = getHistoryItemPath(id)
    if (!filePath || !fs.existsSync(filePath)) return { success: false, message: '历史图片不存在' }
    try {
      utools.copyImage(filePath)
      return { success: true }
    } catch (e) {
      try {
        clipboard.writeImage(nativeImage.createFromPath(filePath))
        return { success: true }
      } catch (err) {
        return { success: false, message: '复制失败：' + (err && err.message ? err.message : String(err)) }
      }
    }
  }

  async function handleSaveHistoryAs(id) {
    const filePath = getHistoryItemPath(id)
    if (!filePath || !fs.existsSync(filePath)) return { success: false, canceled: false, error: '历史图片不存在' }
    const meta = readHistoryMeta().find(item => item.id === id)
    return saveImageWithDialog(filePath, meta ? meta.width : 0, meta ? meta.height : 0)
  }

  async function handlePinHistory(id) {
    const filePath = getHistoryItemPath(id)
    if (!filePath || !fs.existsSync(filePath)) return { success: false, message: '历史图片不存在' }
    const meta = readHistoryMeta().find(item => item.id === id)
    try {
      await createPinFromImageFile(filePath, { width: meta ? meta.width : 0, height: meta ? meta.height : 0 })
      return { success: true }
    } catch (e) {
      return { success: false, message: '置顶失败：' + (e && e.message ? e.message : String(e)) }
    }
  }

  function handleDeleteHistory(id) {
    if (!isValidHistoryId(id)) return { success: false }
    removeHistoryFiles(id)
    const list = readHistoryMeta().filter(item => item && item.id !== id)
    writeHistoryMeta(list)
    return { success: true }
  }

  function handleClearHistory() {
    const list = readHistoryMeta()
    list.forEach(item => {
      if (!item) return
      if (item.filePath) safeRemove(item.filePath)
      if (item.id) {
        safeRemove(getHistoryThumbPath(item.id))
        safeRemove(path.join(getLegacyHistoryDir(), item.id + '.png'))
        safeRemove(path.join(getLegacyHistoryDir(), item.id + '.thumb.jpg'))
      }
    })
    try {
      const legacyDir = getLegacyHistoryDir()
      if (fs.existsSync(legacyDir)) {
        fs.readdirSync(legacyDir).forEach(name => {
          if (name === 'history.json' || name.endsWith('.png') || name.endsWith('.thumb.jpg')) {
            safeRemove(path.join(legacyDir, name))
          }
        })
      }
    } catch (e) {}
    writeHistoryMeta([])
    return { success: true }
  }

  function handleChooseDirectory() {
    try {
      const dirs = utools.showOpenDialog({
        title: '选择截图存放目录',
        properties: ['openDirectory', 'createDirectory']
      })
      if (!dirs || !dirs.length) return { success: false, canceled: true }
      const next = saveSettings({ saveDir: dirs[0] })
      return { success: true, saveDir: next.saveDir, defaultSaveDir: getDefaultSaveDir(), settings: next }
    } catch (e) {
      return { success: false, canceled: false, message: e && e.message ? e.message : String(e) }
    }
  }

  // ---------------------------------------------------------------
  // IPC 监听
  // ---------------------------------------------------------------

  ipcRenderer.on('devclaw-screenshot:ready', (event, payload) => {
    const session = captureSession
    if (!session || !payload || !payload.overlayId) return
    const entry = session.overlays.get(payload.overlayId)
    if (entry) showOverlay(entry)
  })

  ipcRenderer.on('devclaw-screenshot:hello', (event, payload) => {
    const session = captureSession
    if (!session || !payload || !payload.overlayId) return
    const entry = session.overlays.get(payload.overlayId)
    if (!entry) return
    if (entry.initPayload && entry.win && !entry.win.isDestroyed()) {
      try {
        entry.win.webContents.send('devclaw-capture:init', entry.initPayload)
      } catch (e) {}
    }
  })

  ipcRenderer.on('devclaw-screenshot:cancel', (event, payload) => {
    const session = captureSession
    if (!session) return
    if (payload && payload.overlayId && !session.overlays.has(payload.overlayId)) return
    endCaptureSession(session, {
      restoreMain: session.fromPanel && getSettings().returnAfterCapture
    })
  })

  ipcRenderer.on('devclaw-screenshot:complete', async (event, payload) => {
    const session = captureSession
    if (!session || !payload || !payload.overlayId) return
    const entry = session.overlays.get(payload.overlayId)
    if (!entry) return
    if (session.processing) return
    session.processing = true
    const imagePath = payload.imagePath
    try {
      const action = payload.action
      const width = Number(payload.width) || 0
      const height = Number(payload.height) || 0
      if (!imagePath || !fs.existsSync(imagePath)) {
        session.processing = false
        if (entry.win && !entry.win.isDestroyed()) {
          try { entry.win.webContents.send('devclaw-capture:save-result', { success: false, canceled: false, error: '截图临时文件不存在' }) } catch (e) {}
        }
        return
      }
      if (action === 'save') {
        setSessionAlwaysOnTop(session, false)
        const result = await saveImageWithDialog(imagePath, width, height)
        if (captureSession !== session) {
          removeFile(imagePath)
          return
        }
        if (!result.success) {
          setSessionAlwaysOnTop(session, true)
          session.processing = false
          if (!result.canceled) {
            try { utools.showNotification('保存截图失败：' + (result.error || '未知错误')) } catch (e) {}
          }
          try {
            if (entry.win && !entry.win.isDestroyed()) {
              entry.win.show()
              if (entry.win.focus) entry.win.focus()
              if (entry.win.focusOnWebView) entry.win.focusOnWebView()
              entry.win.webContents.send('devclaw-capture:save-result', result)
            }
          } catch (e) {}
          removeFile(imagePath)
          return
        }
        await finalizeResult({
          action: 'save',
          imagePath,
          width,
          height,
          fromPanel: session.fromPanel,
          savePath: result.path,
          pinX: payload.pinX,
          pinY: payload.pinY
        })
      } else if (action === 'copy' || action === 'pin') {
        await finalizeResult({
          action,
          imagePath,
          width,
          height,
          fromPanel: session.fromPanel,
          pinX: payload.pinX,
          pinY: payload.pinY
        })
      } else {
        removeFile(imagePath)
      }
    } catch (error) {
      console.error('[DevClaw] 处理截图结果失败:', error)
      try { utools.showNotification('截图处理失败：' + (error && error.message ? error.message : String(error))) } catch (e) {}
      if (captureSession === session) {
        endCaptureSession(session, {
          restoreMain: session.fromPanel && getSettings().returnAfterCapture
        })
      }
    } finally {
      removeFile(imagePath)
    }
  })

  ipcRenderer.on('devclaw-pin:ready', (event, payload) => {
    if (!payload || !payload.pinId) return
    const pin = findPin(payload.pinId)
    if (!pin) return
    showPinWithBounds(pin, payload.width, payload.height)
  })

  ipcRenderer.on('devclaw-pin:hello', (event, payload) => {
    if (!payload || !payload.pinId) return
    const pin = findPin(payload.pinId)
    if (!pin || pin.closed) return
    if (pin.initPayload && pin.win && !pin.win.isDestroyed()) {
      try {
        pin.win.webContents.send('devclaw-pin:init', pin.initPayload)
      } catch (e) {}
    }
  })

  ipcRenderer.on('devclaw-pin:move', (event, payload) => {
    if (!payload || !payload.pinId) return
    const pin = findPin(payload.pinId)
    if (!pin || pin.closed) return
    const x = Math.round(Number(payload.x) || 0)
    const y = Math.round(Number(payload.y) || 0)
    pin.x = x
    pin.y = y
    try {
      pin.win.setPosition(x, y)
    } catch (e) {}
  })

  ipcRenderer.on('devclaw-pin:resize', (event, payload) => {
    if (!payload || !payload.pinId) return
    const pin = findPin(payload.pinId)
    if (!pin || pin.closed) return
    const width = Math.max(20, Math.round(Number(payload.width) || 20))
    const height = Math.max(20, Math.round(Number(payload.height) || 20))
    pin.width = width
    pin.height = height
    try {
      pin.win.setSize(width, height)
    } catch (e) {}
  })

  ipcRenderer.on('devclaw-pin:action', async (event, payload) => {
    if (!payload || !payload.pinId) return
    const pin = findPin(payload.pinId)
    if (!pin || pin.closed) return
    await handlePinAction(pin, payload.type)
  })

  ipcRenderer.on('devclaw-pin:menu', (event, payload) => {
    if (!payload || !payload.pinId) return
    const pin = findPin(payload.pinId)
    if (!pin || pin.closed) return
    openPinMenu(pin)
  })

  ipcRenderer.on('devclaw-pinmenu:ready', (event, payload) => {
    if (!payload) return
    const rec = pinMenuState
    if (!rec || rec.id !== payload.menuId || rec.closed) return
    showPinMenuWindow(rec)
  })

  ipcRenderer.on('devclaw-pinmenu:action', async (event, payload) => {
    if (!payload) return
    closePinMenu(payload.menuId)
    const pin = findPin(payload.pinId)
    if (!pin || pin.closed) return
    if (payload.action === 'reset') {
      try {
        if (pin.win && !pin.win.isDestroyed()) {
          pin.win.webContents.send('devclaw-pin:reset-zoom', { pinId: pin.pinId })
          if (pin.win.focusOnWebView) pin.win.focusOnWebView()
        }
      } catch (e) {}
      return
    }
    await handlePinAction(pin, payload.action)
  })

  ipcRenderer.on('devclaw-pinmenu:close', (event, payload) => {
    closePinMenu(payload && payload.menuId)
  })

  ipcRenderer.on('devclaw-pin:close', (event, payload) => {
    if (payload && payload.pinId) closePin(payload.pinId)
  })

  ipcRenderer.on('devclaw-pin:closed', (event, payload) => {
    if (payload && payload.pinId) cleanupPinRecord(payload.pinId)
  })

  migrateLegacyHistory()
  cleanupOldTempFiles()
  prewarmCaptureHelper()

  return {
    screenshotStart: startCapture,
    screenshotWarmup: warmupCaptureDisplays,
    screenshotHideForColorPick: hideWindowForColorPick,
    screenshotRestoreForColorPick: restoreWindowAfterColorPick,
    screenshotGetSettings: () => ({ settings: getSettings(), defaultSaveDir: getDefaultSaveDir() }),
    screenshotSaveSettings: (patch) => {
      const next = saveSettings(patch)
      return { settings: next, defaultSaveDir: getDefaultSaveDir() }
    },
    screenshotChooseDirectory: handleChooseDirectory,
    screenshotGetHistory: () => ({ items: getHistoryItems() }),
    screenshotDeleteHistory: handleDeleteHistory,
    screenshotClearHistory: handleClearHistory,
    screenshotCopyHistory: handleCopyHistory,
    screenshotSaveHistoryAs: handleSaveHistoryAs,
    screenshotPinHistory: handlePinHistory,
    screenshotOpenHistoryFolder: () => {
      try {
        const dir = getEffectiveSaveDir(getSettings())
        if (dir) utools.shellOpenPath(dir)
        return { success: true }
      } catch (e) {
        return { success: false }
      }
    },
    screenshotPinClipboard: pinClipboard,
    screenshotPinText: pinText,
    screenshotPinImageData: pinImageData,
    screenshotGetPinsState: getPinsState,
    screenshotTogglePins: togglePins,
    screenshotCloseAllPins: closeAllPins
  }
}
