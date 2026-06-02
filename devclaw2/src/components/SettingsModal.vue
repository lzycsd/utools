<template>
  <div class="modal-overlay" @click.self="handleClose">
    <div class="modal-content" style="max-width: 800px;">
      <div class="modal-header">
        <h3><SettingsIcon :size="16" /> 设置</h3>
        <button class="modal-close" @click="handleClose">×</button>
      </div>
      <div class="modal-body" style="padding: 0; overflow: hidden; display: flex; flex-direction: column;">
        <div class="settings-layout">
          <div class="settings-nav">
            <div class="settings-nav-item" :class="{ active: tab === 'general' }" @click="tab = 'general'"><WrenchIcon :size="14" /> 常规</div>
            <div class="settings-nav-item" :class="{ active: tab === 'features' }" @click="tab = 'features'"><SlidersHorizontalIcon :size="14" /> 功能</div>
            <div class="settings-nav-item" :class="{ active: tab === 'about' }" @click="tab = 'about'"><InfoIcon :size="14" /> 关于 DevClaw</div>
          </div>
          <div v-if="tab === 'general'" class="settings-panel">
            <div class="settings-group">
              <div class="settings-group-title">偏好设置</div>
              <div class="settings-item">
                <div class="settings-item-info"><div class="settings-item-label">导航栏显示设置</div><div class="settings-item-desc">决定下次打开软件时左侧目录默认切换到哪个标签页</div></div>
                <select v-model="settings.defaultNavTab" class="settings-select"><option value="directory">功能目录</option><option value="favorites">收藏夹</option><option value="frequent">高频</option></select>
              </div>
              <div class="settings-item">
                <div class="settings-item-info"><div class="settings-item-label">目录排序设置</div><div class="settings-item-desc">设置目录默认排序方式</div></div>
                <select v-model="settings.directorySortRule" class="settings-select"><option value="none">不排序</option><option value="frequency">高频排序</option></select>
              </div>
              <div class="settings-item">
                <div class="settings-item-info"><div class="settings-item-label">目录默认折叠方式</div><div class="settings-item-desc">设置一级目录的默认全部折叠/全部展开</div></div>
                <select v-model="settings.directoryCollapseMode" class="settings-select"><option value="collapsed">全部折叠</option><option value="expanded">全部展开</option></select>
              </div>
              <div class="settings-item">
                <div class="settings-item-info"><div class="settings-item-label">收藏夹默认折叠方式</div><div class="settings-item-desc">设置收藏夹的默认全部折叠/全部展开</div></div>
                <select v-model="settings.favoritesCollapseMode" class="settings-select"><option value="collapsed">全部折叠</option><option value="expanded">全部展开</option></select>
              </div>
            </div>
          </div>
          <div v-if="tab === 'features'" class="settings-panel">
            <div class="settings-group">
              <div class="settings-group-title">格式化合集</div>
              <div class="settings-item">
                <div class="settings-item-info"><div class="settings-item-label">JSON 工具默认主题</div><div class="settings-item-desc">设置 JSON 工具打开时使用的默认主题</div></div>
                <select v-model="settings.jsonTheme" class="settings-select"><option value="light">Light</option><option value="dark">Dark</option><option value="darcula">Darcula</option></select>
              </div>
            </div>
          </div>
          <div v-if="tab === 'about'" class="settings-panel">
            <div class="about-header">
              <TerminalIcon :size="48" />
              <div><div class="about-app-name">DevClaw</div><div class="about-app-desc">开发者工具集</div></div>
              <div class="about-version-badge">v{{ APP_VERSION }}</div>
            </div>
            <div class="changelog-title"><ScrollTextIcon :size="14" /> 更新日志</div>
            <div>
              <div v-for="day in changelog" :key="day.date" class="changelog-day">
                <div class="changelog-day-header">{{ day.date }}</div>
                <div v-for="ver in day.versions" :key="ver.version" class="changelog-version">
                  <div class="changelog-version-header" @click="toggleVersion(ver.version)"><span class="changelog-version-tag">v{{ ver.version }}</span></div>
                  <div v-if="expandedVersions.has(ver.version)" class="changelog-version-body">
                    <template v-for="group in ver.changes" :key="group.category">
                      <div class="changelog-category">{{ group.category }}</div>
                      <div v-for="item in group.items" :key="item" class="changelog-item" :class="group.type">{{ item }}</div>
                    </template>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
      <div class="modal-footer">
        <div style="display: flex; gap: 8px;">
          <button class="secondary" @click="openExportDialog">导出配置</button>
          <button class="secondary" @click="openImportDialog">导入配置</button>
        </div>
        <div style="display: flex; gap: 8px;">
          <button class="secondary" @click="resetSettings">恢复缺省设置</button>
          <button class="primary" @click="saveAndClose">保存</button>
        </div>
      </div>
    </div>
  </div>
  <div v-if="showCloseConfirm" class="dialog-overlay">
    <div class="dialog-box">
      <div class="dialog-title">未保存的设置</div>
      <div class="dialog-message">设置已修改但未保存，是否保存并退出？</div>
      <div class="dialog-actions">
        <button class="dialog-btn" @click="discardAndClose">不保存</button>
        <button class="dialog-btn dialog-btn-primary" @click="saveAndClose">保存并退出</button>
      </div>
    </div>
  </div>
  <div v-if="showResetConfirm" class="dialog-overlay">
    <div class="dialog-box">
      <div class="dialog-title">恢复缺省设置</div>
      <div class="dialog-message">确定要恢复所有设置为默认值吗？此操作将丢失当前的自定义设置。</div>
      <div class="dialog-actions">
        <button class="dialog-btn" @click="showResetConfirm = false">取消</button>
        <button class="dialog-btn dialog-btn-danger" @click="confirmReset">确认恢复</button>
      </div>
    </div>
  </div>
  <div v-if="showExportDialog" class="dialog-overlay" @click.self="showExportDialog = false">
    <div class="dialog-box" style="width: 500px; max-width: 90vw;">
      <div class="dialog-title">导出配置</div>
      <div class="dialog-message" style="margin-bottom: 12px;">以下是你的配置内容，可以复制或下载文件保存。</div>
      <textarea readonly class="export-textarea" v-model="exportedJson" style="width: 100%; height: 200px; resize: none; font-family: monospace; font-size: 12px; padding: 8px; border: 1px solid #ddd; border-radius: 4px; margin-bottom: 12px;"></textarea>
      <div class="dialog-actions">
        <button class="dialog-btn" @click="showExportDialog = false">关闭</button>
        <button class="dialog-btn dialog-btn-primary" @click="copyExportJson">复制</button>
        <button class="dialog-btn dialog-btn-primary" @click="downloadExportJson">下载文件</button>
      </div>
    </div>
  </div>
  <div v-if="showImportDialog" class="dialog-overlay" @click.self="showImportDialog = false">
    <div class="dialog-box" style="width: 500px; max-width: 90vw;">
      <div class="dialog-title">导入配置</div>
      <div class="dialog-message" style="margin-bottom: 12px;">请粘贴之前导出的配置文件内容，或从文件加载。</div>
      <textarea class="import-textarea" v-model="importJsonInput" placeholder="粘贴配置内容..." style="width: 100%; height: 200px; resize: none; font-family: monospace; font-size: 12px; padding: 8px; border: 1px solid #ddd; border-radius: 4px; margin-bottom: 12px;"></textarea>
      <div v-if="importError" class="import-error" style="color: #d32f2f; font-size: 13px; margin-bottom: 12px;">{{ importError }}</div>
      <div class="dialog-actions">
        <button class="dialog-btn" @click="showImportDialog = false">取消</button>
        <button class="dialog-btn" @click="loadImportFile">从文件加载</button>
        <button class="dialog-btn dialog-btn-primary" @click="confirmImport">确认导入</button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, computed, inject } from 'vue'
import { Settings, Wrench, Info, Terminal, ScrollText, SlidersHorizontal } from 'lucide-vue-next'
import { APP_VERSION, CHANGELOG } from '@/utils'
import { useSettings } from '@/composables'

const SettingsIcon = Settings
const WrenchIcon = Wrench
const InfoIcon = Info
const TerminalIcon = Terminal
const ScrollTextIcon = ScrollText
const SlidersHorizontalIcon = SlidersHorizontal

const emit = defineEmits(['close'])

const { showNotification } = inject('notification')

const tab = ref('general')
const { settings, saveSettings, resetSettings: reset, exportSettings, importSettings } = useSettings()

const initialValues = {
  defaultNavTab: settings.defaultNavTab,
  directorySortRule: settings.directorySortRule,
  directoryCollapseMode: settings.directoryCollapseMode,
  favoritesCollapseMode: settings.favoritesCollapseMode,
  jsonTheme: settings.jsonTheme
}

const hasUnsavedChanges = computed(() => {
  return settings.defaultNavTab !== initialValues.defaultNavTab ||
    settings.directorySortRule !== initialValues.directorySortRule ||
    settings.directoryCollapseMode !== initialValues.directoryCollapseMode ||
    settings.favoritesCollapseMode !== initialValues.favoritesCollapseMode ||
    settings.jsonTheme !== initialValues.jsonTheme
})

const showCloseConfirm = ref(false)
const showResetConfirm = ref(false)
const showExportDialog = ref(false)
const showImportDialog = ref(false)
const exportedJson = ref('')
const importJsonInput = ref('')
const importError = ref('')

function handleClose() {
  if (hasUnsavedChanges.value) {
    showCloseConfirm.value = true
  } else {
    emit('close')
  }
}

function saveAndClose() {
  saveSettings()
  showCloseConfirm.value = false
  emit('close')
}

function discardAndClose() {
  settings.defaultNavTab = initialValues.defaultNavTab
  settings.directorySortRule = initialValues.directorySortRule
  settings.directoryCollapseMode = initialValues.directoryCollapseMode
  settings.favoritesCollapseMode = initialValues.favoritesCollapseMode
  settings.jsonTheme = initialValues.jsonTheme
  saveSettings()
  showCloseConfirm.value = false
  emit('close')
}

const changelog = reactive(CHANGELOG)
const expandedVersions = reactive(new Set())

function toggleVersion(version) {
  if (expandedVersions.has(version)) {
    expandedVersions.delete(version)
  } else {
    expandedVersions.add(version)
  }
}

function resetSettings() { showResetConfirm.value = true }

function confirmReset() {
  reset()
  initialValues.defaultNavTab = settings.defaultNavTab
  initialValues.directorySortRule = settings.directorySortRule
  initialValues.directoryCollapseMode = settings.directoryCollapseMode
  initialValues.favoritesCollapseMode = settings.favoritesCollapseMode
  initialValues.jsonTheme = settings.jsonTheme
  showResetConfirm.value = false
  showNotification('settings', '已恢复为默认设置', 'success')
}

function openExportDialog() {
  exportedJson.value = exportSettings()
  showExportDialog.value = true
}

function copyExportJson(e) {
  if (e) e.stopPropagation()
  if (window.utools?.copyText) {
    window.utools.copyText(exportedJson.value)
  } else {
    navigator.clipboard.writeText(exportedJson.value)
  }
  showExportDialog.value = false
  showNotification('settings', '配置已复制到剪贴板', 'success')
}

function downloadExportJson(e) {
  if (e) e.stopPropagation()
  if (window.utools?.showSaveDialog) {
    const defaultPath = window.utools.getPath('downloads') || ''
    const savePath = window.utools.showSaveDialog({
      title: '保存配置文件',
      defaultPath: defaultPath ? `${defaultPath}/devclaw-settings.json` : 'devclaw-settings.json',
      filters: [{ name: 'JSON 文件', extensions: ['json'] }]
    })
    if (savePath && window.utoolsApi?.writeFile) {
      const success = window.utoolsApi.writeFile(savePath, exportedJson.value)
      if (success) {
        showExportDialog.value = false
        showNotification('settings', '配置文件导出成功', 'success')
      } else {
        showNotification('settings', '配置文件导出失败', 'error')
      }
    }
  } else {
    const blob = new Blob([exportedJson.value], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'devclaw-settings.json'
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
    showExportDialog.value = false
    showNotification('settings', '配置文件导出成功', 'success')
  }
}

function openImportDialog() {
  importJsonInput.value = ''
  importError.value = ''
  showImportDialog.value = true
}

function loadImportFile(e) {
  if (e) e.stopPropagation()
  if (window.utools?.showOpenDialog) {
    const filePaths = window.utools.showOpenDialog({
      title: '选择配置文件',
      filters: [{ name: 'JSON 文件', extensions: ['json'] }],
      properties: ['openFile']
    })
    if (filePaths && filePaths.length > 0 && window.utoolsApi?.readFile) {
      const content = window.utoolsApi.readFile(filePaths[0])
      if (content) {
        importJsonInput.value = content
        importError.value = ''
      } else {
        importError.value = '文件读取失败'
      }
    }
  } else {
    const input = document.createElement('input')
    input.type = 'file'
    input.accept = '.json,application/json'
    input.onchange = (ev) => {
      const file = ev.target.files[0]
      if (!file) return
      const reader = new FileReader()
      reader.onload = (event) => {
        importJsonInput.value = event.target.result
        importError.value = ''
      }
      reader.onerror = () => {
        importError.value = '文件读取失败'
      }
      reader.readAsText(file)
    }
    input.click()
  }
}

function confirmImport(e) {
  if (e) e.stopPropagation()
  const result = importSettings(importJsonInput.value)
  if (result.success) {
    initialValues.defaultNavTab = settings.defaultNavTab
    initialValues.directorySortRule = settings.directorySortRule
    initialValues.directoryCollapseMode = settings.directoryCollapseMode
    initialValues.favoritesCollapseMode = settings.favoritesCollapseMode
    initialValues.jsonTheme = settings.jsonTheme
    showImportDialog.value = false
    showNotification('settings', '配置导入成功', 'success')
  } else {
    importError.value = result.error
  }
}
</script>
