import { reactive, ref } from 'vue'
import { useNotification } from './useNotification'

const { showNotification } = useNotification()

export const screenshotCommand = ref(null)

export function dispatchScreenshotCommand(action, payload = null) {
  screenshotCommand.value = { action, payload, time: Date.now() }
}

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

const screenshotState = reactive({
  settings: { ...defaultSettings },
  defaultSaveDir: '',
  history: [],
  pins: { count: 0, visible: true },
  hotkeys: { capture: null, pin: null },
  loaded: false
})

function getApi() {
  if (typeof window !== 'undefined' && window.utoolsApi) return window.utoolsApi
  return null
}

function notify(message, type = 'info') {
  showNotification('screenshot', message, type)
}

function formatScreenshotTime(ts) {
  const d = new Date(ts)
  const pad = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`
}

async function loadSettings() {
  const api = getApi()
  if (!api || typeof api.screenshotGetSettings !== 'function') {
    screenshotState.loaded = true
    return
  }
  try {
    const res = await api.screenshotGetSettings()
    if (res && res.settings) Object.assign(screenshotState.settings, defaultSettings, res.settings)
    if (res && res.defaultSaveDir) screenshotState.defaultSaveDir = res.defaultSaveDir
  } catch (e) {
    notify('读取截图设置失败：' + (e && e.message ? e.message : e), 'error')
  }
  screenshotState.loaded = true
}

async function saveSettings(showTip = false) {
  const api = getApi()
  if (!api || typeof api.screenshotSaveSettings !== 'function') return
  try {
    const res = await api.screenshotSaveSettings({ ...screenshotState.settings })
    if (res && res.settings) Object.assign(screenshotState.settings, defaultSettings, res.settings)
    if (res && res.defaultSaveDir) screenshotState.defaultSaveDir = res.defaultSaveDir
    if (showTip) notify('设置已保存', 'success')
  } catch (e) {
    notify('保存设置失败：' + (e && e.message ? e.message : e), 'error')
  }
}

async function chooseSaveDir() {
  const api = getApi()
  if (!api || typeof api.screenshotChooseDirectory !== 'function') return
  try {
    const res = await api.screenshotChooseDirectory()
    if (res && res.success) {
      screenshotState.settings.saveDir = res.saveDir || ''
      if (res.defaultSaveDir) screenshotState.defaultSaveDir = res.defaultSaveDir
      notify('默认保存目录已更新', 'success')
    } else if (res && !res.canceled) {
      notify('选择目录失败：' + (res.message || '未知错误'), 'error')
    }
  } catch (e) {
    notify('选择目录失败：' + (e && e.message ? e.message : e), 'error')
  }
}

async function clearSaveDir() {
  screenshotState.settings.saveDir = ''
  await saveSettings()
  notify('已恢复默认保存目录', 'success')
}

async function loadHistory() {
  const api = getApi()
  if (!api || typeof api.screenshotGetHistory !== 'function') return
  try {
    const res = await api.screenshotGetHistory()
    screenshotState.history = (res && Array.isArray(res.items)) ? res.items : []
  } catch (e) {
    screenshotState.history = []
  }
}

async function loadPinsState() {
  const api = getApi()
  if (!api || typeof api.screenshotGetPinsState !== 'function') return
  try {
    const res = await api.screenshotGetPinsState()
    if (res) screenshotState.pins = { count: res.count || 0, visible: res.visible !== false }
  } catch (e) {}
}

function loadHotkeys() {
  try {
    if (typeof window !== 'undefined' && window.utools) {
      const getKey = typeof window.utools.getCmdHotKey === 'function' ? window.utools.getCmdHotKey.bind(window.utools) : null
      if (getKey) {
        screenshotState.hotkeys.capture = getKey('截图') || getKey('截图工具') || getKey('screenshot') || null
        screenshotState.hotkeys.pin = getKey('贴图') || null
      } else if (typeof window.utools.redirectHotKeySetting === 'function') {
        screenshotState.hotkeys.capture = '请在 uTools 中配置'
        screenshotState.hotkeys.pin = '请在 uTools 中配置'
      } else {
        screenshotState.hotkeys.capture = null
        screenshotState.hotkeys.pin = null
      }
    }
  } catch (e) {}
}

async function refreshAll() {
  await Promise.all([loadHistory(), loadPinsState()])
  loadHotkeys()
}

async function warmupCapture() {
  const api = getApi()
  if (!api || typeof api.screenshotWarmup !== 'function') return
  try {
    await api.screenshotWarmup()
  } catch (e) {}
}

async function startCapture(mode = 'region', from = 'panel') {
  const api = getApi()
  if (!api || typeof api.screenshotStart !== 'function') {
    notify('utoolsApi 不可用，请在 uTools 环境中运行本工具', 'error')
    return { success: false, message: 'utoolsApi 不可用' }
  }
  try {
    const res = await api.screenshotStart({ mode, from })
    if (res && res.success === false) {
      const message = res.message || '截图失败'
      notify(message, 'error')
      return res
    }
    return res || { success: true }
  } catch (e) {
    const message = '截图失败：' + (e && e.message ? e.message : e)
    notify(message, 'error')
    return { success: false, message }
  }
}

async function pinClipboard(hideMain = false) {
  const api = getApi()
  if (!api || typeof api.screenshotPinClipboard !== 'function') {
    notify('utoolsApi 不可用，请在 uTools 环境中运行本工具', 'error')
    return { success: false }
  }
  try {
    const res = await api.screenshotPinClipboard({ hideMain })
    if (res && !res.success) {
      notify(res.message || '贴图失败', 'warning')
    } else if (!hideMain) {
      notify('已置顶显示，可拖动调整位置', 'success')
      loadPinsState()
    }
    return res
  } catch (e) {
    const message = '贴图失败：' + (e && e.message ? e.message : e)
    if (!hideMain) notify(message, 'error')
    return { success: false, message }
  }
}

async function pinText(text, hideMain = false) {
  const api = getApi()
  if (!api || typeof api.screenshotPinText !== 'function') {
    notify('utoolsApi 不可用，请在 uTools 环境中运行本工具', 'error')
    return { success: false }
  }
  try {
    const res = await api.screenshotPinText({ text, hideMain })
    if (res && !res.success) {
      notify(res.message || '贴图失败', 'warning')
    } else if (!hideMain) {
      notify('已置顶显示，可拖动调整位置', 'success')
    }
    if (res && res.success) loadPinsState()
    return res
  } catch (e) {
    const message = '贴图失败：' + (e && e.message ? e.message : e)
    notify(message, 'error')
    return { success: false, message }
  }
}

async function pinImageData(dataUrl, hideMain = false) {
  const api = getApi()
  if (!api || typeof api.screenshotPinImageData !== 'function') {
    notify('utoolsApi 不可用，请在 uTools 环境中运行本工具', 'error')
    return { success: false }
  }
  try {
    const res = await api.screenshotPinImageData({ dataUrl, hideMain })
    if (res && !res.success) {
      notify(res.message || '贴图失败', 'warning')
    } else if (!hideMain) {
      notify('已置顶显示，可拖动调整位置', 'success')
    }
    if (res && res.success) loadPinsState()
    return res
  } catch (e) {
    const message = '贴图失败：' + (e && e.message ? e.message : e)
    notify(message, 'error')
    return { success: false, message }
  }
}

async function togglePins() {
  const api = getApi()
  if (!api || typeof api.screenshotTogglePins !== 'function') return
  try {
    const res = await api.screenshotTogglePins()
    if (res) screenshotState.pins = { count: res.count || 0, visible: res.visible !== false }
  } catch (e) {}
}

async function closeAllPins() {
  const api = getApi()
  if (!api || typeof api.screenshotCloseAllPins !== 'function') return
  try {
    const res = await api.screenshotCloseAllPins()
    if (res) screenshotState.pins = { count: res.count || 0, visible: res.visible !== false }
    notify('已关闭全部贴图', 'info')
  } catch (e) {}
}

async function copyHistory(item) {
  const api = getApi()
  if (!api || typeof api.screenshotCopyHistory !== 'function') return
  try {
    const res = await api.screenshotCopyHistory(item.id)
    if (res && res.success) notify('已复制到剪贴板', 'success')
    else notify(res && res.message ? res.message : '复制失败', 'error')
  } catch (e) {
    notify('复制失败：' + (e && e.message ? e.message : e), 'error')
  }
}

async function saveHistory(item) {
  const api = getApi()
  if (!api || typeof api.screenshotSaveHistoryAs !== 'function') return
  try {
    const res = await api.screenshotSaveHistoryAs(item.id)
    if (res && res.success) notify('已保存：' + res.path, 'success')
    else if (res && !res.canceled) notify('保存失败：' + (res.error || res.message || '未知错误'), 'error')
  } catch (e) {
    notify('保存失败：' + (e && e.message ? e.message : e), 'error')
  }
}

async function pinHistory(item) {
  const api = getApi()
  if (!api || typeof api.screenshotPinHistory !== 'function') return
  try {
    const res = await api.screenshotPinHistory(item.id)
    if (res && res.success) {
      notify('已置顶显示，可拖动调整位置', 'success')
      loadPinsState()
    } else {
      notify(res && res.message ? res.message : '置顶失败', 'error')
    }
  } catch (e) {
    notify('置顶失败：' + (e && e.message ? e.message : e), 'error')
  }
}

async function deleteHistory(item) {
  const api = getApi()
  if (!api || typeof api.screenshotDeleteHistory !== 'function') return
  try {
    await api.screenshotDeleteHistory(item.id)
    await loadHistory()
  } catch (e) {
    notify('删除失败：' + (e && e.message ? e.message : e), 'error')
  }
}

async function clearHistory() {
  const api = getApi()
  if (!api || typeof api.screenshotClearHistory !== 'function') return
  try {
    await api.screenshotClearHistory()
    await loadHistory()
  } catch (e) {
    notify('清空失败：' + (e && e.message ? e.message : e), 'error')
  }
}

async function openHistoryFolder() {
  const api = getApi()
  if (!api || typeof api.screenshotOpenHistoryFolder !== 'function') return
  try {
    await api.screenshotOpenHistoryFolder()
  } catch (e) {}
}

function pickScreenColorCompat() {
  return new Promise(resolve => {
    let settled = false
    const done = (color) => {
      if (settled) return
      settled = true
      resolve(color || null)
    }
    try {
      const result = window.utools.screenColorPick((color) => done(color))
      if (result && typeof result.then === 'function') {
        result.then(color => done(color)).catch(() => done(null))
      }
    } catch (e) {
      done(null)
    }
  })
}

async function colorPick() {
  if (typeof window === 'undefined' || !window.utools || typeof window.utools.screenColorPick !== 'function') {
    notify('当前环境不支持屏幕取色', 'error')
    return
  }
  const api = getApi()
  const hideOnPick = screenshotState.settings.hideWindowOnColorPick !== false
  let hiddenState = null
  let hiddenMainFallback = false
  if (hideOnPick) {
    if (api && typeof api.screenshotHideForColorPick === 'function') {
      try {
        hiddenState = await api.screenshotHideForColorPick()
      } catch (e) {
        hiddenState = null
      }
    }
    if (!hiddenState) {
      const isMain = typeof window.utools.getWindowType === 'function' ? window.utools.getWindowType() === 'main' : false
      if (isMain && typeof window.utools.hideMainWindow === 'function') {
        try {
          if (window.utools.hideMainWindow()) hiddenMainFallback = true
        } catch (e) {}
      }
    }
    const hidAnything = hiddenMainFallback || !!(hiddenState && (hiddenState.hiddenMain || hiddenState.hiddenDetached))
    if (hidAnything) await new Promise(resolve => setTimeout(resolve, 220))
  }
  let color = null
  try {
    color = await pickScreenColorCompat()
  } finally {
    if (hiddenState && api && typeof api.screenshotRestoreForColorPick === 'function') {
      try {
        await api.screenshotRestoreForColorPick(hiddenState)
      } catch (e) {}
    }
    if (hiddenMainFallback && typeof window.utools.showMainWindow === 'function') {
      try { window.utools.showMainWindow() } catch (e) {}
    }
  }
  if (color && color.hex) {
    try { window.utools.copyText(color.hex) } catch (e) {}
    notify(`已复制颜色 ${String(color.hex).toUpperCase()}（${color.rgb || ''}）`, 'success')
  }
}

function goHotkeySetting(label) {
  try {
    if (window.utools && typeof window.utools.redirectHotKeySetting === 'function') {
      window.utools.redirectHotKeySetting(label)
    }
  } catch (e) {}
  setTimeout(loadHotkeys, 500)
}

export function useScreenshot() {
  return {
    screenshotState,
    loadSettings,
    saveSettings,
    chooseSaveDir,
    clearSaveDir,
    loadHistory,
    loadPinsState,
    loadHotkeys,
    refreshAll,
    warmupCapture,
    startCapture,
    pinClipboard,
    pinText,
    pinImageData,
    togglePins,
    closeAllPins,
    copyHistory,
    saveHistory,
    pinHistory,
    deleteHistory,
    clearHistory,
    openHistoryFolder,
    colorPick,
    goHotkeySetting,
    formatScreenshotTime
  }
}
