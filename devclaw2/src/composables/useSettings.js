import { reactive } from 'vue'
import { useUtools } from './useUtools'

const { dbGet, dbPut, dbRemove } = useUtools()

const settings = reactive({
  defaultNavTab: 'directory',
  directorySortRule: 'frequency',
  directoryCollapseMode: 'collapsed',
  favoritesCollapseMode: 'expanded',
  jsonTheme: 'light'
})

function loadSettings() {
  const data = dbGet('devClawGeneralSettings')
  if (data) {
    settings.defaultNavTab = data.defaultNavTab || 'directory'
    settings.directorySortRule = data.directorySortRule || 'frequency'
    settings.directoryCollapseMode = data.directoryCollapseMode || 'collapsed'
    settings.favoritesCollapseMode = data.favoritesCollapseMode || 'expanded'
    settings.jsonTheme = data.jsonTheme || 'light'
  }
}

loadSettings()

function saveSettings() {
  dbPut('devClawGeneralSettings', { ...settings })
}

function resetSettings() {
  dbRemove('devClawGeneralSettings')
  settings.defaultNavTab = 'directory'
  settings.directorySortRule = 'frequency'
  settings.directoryCollapseMode = 'collapsed'
  settings.favoritesCollapseMode = 'expanded'
  settings.jsonTheme = 'light'
}

function exportSettings() {
  const exportData = {
    version: 1,
    timestamp: Date.now(),
    data: {
      defaultNavTab: settings.defaultNavTab,
      directorySortRule: settings.directorySortRule,
      directoryCollapseMode: settings.directoryCollapseMode,
      favoritesCollapseMode: settings.favoritesCollapseMode,
      jsonTheme: settings.jsonTheme
    }
  }
  return JSON.stringify(exportData, null, 2)
}

function importSettings(jsonStr) {
  try {
    const imported = JSON.parse(jsonStr)
    if (!imported.data || typeof imported.data !== 'object') {
      return { success: false, error: '配置格式无效：缺少 data 字段' }
    }
    const data = imported.data
    if (typeof data.defaultNavTab === 'string') settings.defaultNavTab = data.defaultNavTab
    if (typeof data.directorySortRule === 'string') settings.directorySortRule = data.directorySortRule
    if (typeof data.directoryCollapseMode === 'string') settings.directoryCollapseMode = data.directoryCollapseMode
    if (typeof data.favoritesCollapseMode === 'string') settings.favoritesCollapseMode = data.favoritesCollapseMode
    if (typeof data.jsonTheme === 'string') settings.jsonTheme = data.jsonTheme
    saveSettings()
    return { success: true }
  } catch (e) {
    return { success: false, error: 'JSON 解析失败：' + e.message }
  }
}

export function useSettings() {
  return { settings, loadSettings, saveSettings, resetSettings, exportSettings, importSettings }
}
