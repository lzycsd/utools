<template>
  <div class="tool-panel active shot-panel" data-panel="screenshot">
    <div class="shot-hero">
      <div class="shot-hero-left">
        <div class="shot-hero-title">快速截图 · 标注 · 置顶贴图</div>
        <div class="shot-hero-desc">
          支持区域框选、放大镜取色、矩形 / 箭头 / 文字 / 马赛克等标注；截图后可直接复制、保存，或置顶显示并拖动到任意位置。
        </div>
        <div class="shot-hotkey-row">
          <span class="shot-hotkey-item">截图快捷键：<b>{{ screenshotState.hotkeys.capture || '未设置' }}</b></span>
          <button class="shot-link-btn" @click="goHotkeySetting('截图')"><KeyboardIcon :size="12" /> 设置截图快捷键</button>
          <span class="shot-hotkey-divider"></span>
          <span class="shot-hotkey-item">贴图快捷键：<b>{{ screenshotState.hotkeys.pin || '未设置' }}</b></span>
          <button class="shot-link-btn" @click="goHotkeySetting('贴图')"><KeyboardIcon :size="12" /> 设置贴图快捷键</button>
          <button class="shot-icon-link" title="刷新快捷键状态" @click="refreshHotkeys"><RefreshCwIcon :size="12" /></button>
        </div>
      </div>
      <div class="shot-actions">
        <button class="shot-btn primary big" :disabled="captureBusy || !!countdown" @click="handleStartCapture()">
          <ScissorsIcon :size="16" />
          <span>{{ countdown ? `倒计时 ${countdown}s...` : '开始截图' }}</span>
        </button>
        <div class="shot-actions-row">
          <button class="shot-btn" :disabled="captureBusy || !!countdown" @click="startDelay(3)">
            <TimerIcon :size="13" /> 延时 3s
          </button>
          <button class="shot-btn" :disabled="captureBusy || !!countdown" @click="startDelay(5)">
            <TimerIcon :size="13" /> 延时 5s
          </button>
          <button class="shot-btn" :disabled="captureBusy || !!countdown" @click="handleStartCapture('full')">
            <MonitorIcon :size="13" /> 全屏截图
          </button>
          <button class="shot-btn" :disabled="captureBusy" @click="handlePinClipboard">
            <PinIcon :size="13" /> 贴图剪贴板
          </button>
          <button class="shot-btn" :disabled="captureBusy" @click="handleColorPick">
            <PipetteIcon :size="13" /> 屏幕取色
          </button>
        </div>
      </div>
    </div>

    <div class="shot-pin-bar">
      <span class="shot-pin-info">
        <PinIcon :size="13" />
        当前贴图：<b>{{ screenshotState.pins.count }}</b> 张
        <span v-if="screenshotState.pins.count > 0" class="shot-pin-state">（{{ screenshotState.pins.visible ? '显示中' : '已隐藏' }}）</span>
      </span>
      <div class="shot-pin-actions">
        <button class="shot-btn" :disabled="screenshotState.pins.count === 0" @click="togglePins">
          <EyeIcon v-if="!screenshotState.pins.visible" :size="13" />
          <EyeOffIcon v-else :size="13" />
          {{ screenshotState.pins.visible ? '隐藏全部贴图' : '显示全部贴图' }}
        </button>
        <button class="shot-btn danger" :disabled="screenshotState.pins.count === 0" @click="handleCloseAllPins">
          <Trash2Icon :size="13" /> 关闭全部贴图
        </button>
        <span class="shot-pin-tip">贴图窗口支持拖动移动、滚轮缩放、方向键微调、右键菜单</span>
      </div>
    </div>

    <div class="shot-section">
      <div class="shot-section-header" @click="settingsExpanded = !settingsExpanded">
        <span class="shot-section-title"><SettingsIcon :size="14" /> 截图设置</span>
        <span class="shot-section-toggle" :class="{ expanded: settingsExpanded }">▶</span>
      </div>
      <div v-if="settingsExpanded" class="shot-settings-body">
        <div class="shot-setting-row">
          <label title="截图会自动保存在此目录，并作为「保存」对话框的默认位置">截图存放目录</label>
          <div class="shot-setting-control wide">
            <span class="shot-dir-value" :title="screenshotState.settings.saveDir || screenshotState.defaultSaveDir">
              {{ screenshotState.settings.saveDir || screenshotState.defaultSaveDir || '图片文件夹' }}
            </span>
            <button class="shot-btn small" @click="chooseSaveDir">选择目录</button>
            <button v-if="screenshotState.settings.saveDir" class="shot-btn small" @click="clearSaveDir">恢复默认</button>
          </div>
        </div>
        <div class="shot-setting-row">
          <label>图片格式</label>
          <div class="shot-setting-control">
            <select v-model="screenshotState.settings.format" class="settings-select" @change="saveSettings">
              <option value="png">PNG（无损）</option>
              <option value="jpeg">JPEG</option>
              <option value="webp">WebP</option>
            </select>
          </div>
        </div>
        <div class="shot-setting-row">
          <label>图片质量（JPEG / WebP）</label>
          <div class="shot-setting-control">
            <input v-model.number="screenshotState.settings.quality" type="range" min="40" max="100" step="5" class="shot-range" @change="saveSettings" />
            <span class="shot-setting-value">{{ screenshotState.settings.quality }}</span>
          </div>
        </div>
        <div class="shot-setting-row">
          <label>历史记录保留数量</label>
          <div class="shot-setting-control">
            <select v-model.number="screenshotState.settings.historyMax" class="settings-select" @change="saveSettings">
              <option :value="20">20 张</option>
              <option :value="50">50 张</option>
              <option :value="100">100 张</option>
              <option :value="200">200 张</option>
            </select>
          </div>
        </div>
        <div class="shot-setting-row">
          <label title="点击截图时自动隐藏当前 DevClaw 窗口（含分离窗口），避免把本窗口截入画面">截图后隐藏本窗口</label>
          <div class="shot-setting-control">
            <input v-model="screenshotState.settings.hideWindowOnCapture" type="checkbox" class="shot-checkbox" @change="saveSettings" />
          </div>
        </div>
        <div class="shot-setting-row">
          <label title="点击屏幕取色时自动隐藏当前 DevClaw 窗口（含分离窗口），取色结束后自动恢复显示，避免遮挡取色区域">取色后隐藏本窗口</label>
          <div class="shot-setting-control">
            <input v-model="screenshotState.settings.hideWindowOnColorPick" type="checkbox" class="shot-checkbox" @change="saveSettings" />
          </div>
        </div>
        <div class="shot-setting-row">
          <label title="截图完成后自动将本截图置顶显示，可随意拖动调整位置">截图后置顶截图</label>
          <div class="shot-setting-control">
            <input v-model="screenshotState.settings.autoPin" type="checkbox" class="shot-checkbox" @change="saveSettings" />
          </div>
        </div>
        <div class="shot-setting-row">
          <label>复制或保存后弹出系统通知</label>
          <div class="shot-setting-control">
            <input v-model="screenshotState.settings.notifyOnCopy" type="checkbox" class="shot-checkbox" @change="saveSettings" />
          </div>
        </div>
        <div class="shot-setting-row">
          <label>从面板截图完成后返回主界面</label>
          <div class="shot-setting-control">
            <input v-model="screenshotState.settings.returnAfterCapture" type="checkbox" class="shot-checkbox" @change="saveSettings" />
          </div>
        </div>
      </div>
    </div>

    <div class="shot-history-section">
      <div class="shot-history-header">
        <span class="shot-history-title">
          <HistoryIcon :size="14" /> 截图历史
          <span class="shot-history-count">{{ screenshotState.history.length }} / {{ screenshotState.settings.historyMax }}</span>
        </span>
        <div class="shot-history-actions">
          <button class="shot-btn small" title="打开截图存放目录" @click="openHistoryFolder"><FolderOpenIcon :size="12" /> 打开目录</button>
          <button class="shot-btn small" @click="refreshAll"><RefreshCwIcon :size="12" /> 刷新</button>
          <button class="shot-btn small danger" :disabled="screenshotState.history.length === 0" @click="handleClearHistory">清空历史</button>
        </div>
      </div>
      <div v-if="screenshotState.history.length === 0" class="shot-history-empty">
        <ImagesIcon :size="26" />
        <div>暂无截图历史</div>
        <div class="shot-history-empty-sub">完成一次截图后会自动保存在这里，可随时复制、另存或重新置顶</div>
      </div>
      <div v-else class="shot-history-grid">
        <div v-for="item in screenshotState.history" :key="item.id" class="shot-history-card">
          <div class="shot-history-thumb-wrap" title="点击置顶显示" @click="handlePinHistory(item)">
            <img v-if="item.thumbDataUrl" :src="item.thumbDataUrl" class="shot-history-thumb" alt="" />
            <div v-else class="shot-history-thumb-empty"><ImagesIcon :size="18" /></div>
            <span class="shot-history-dims">{{ item.width }} × {{ item.height }}</span>
          </div>
          <div class="shot-history-meta">
            <span class="shot-history-time">{{ formatScreenshotTime(item.createdAt) }}</span>
            <div class="shot-history-item-actions">
              <button title="复制" @click="copyHistory(item)"><CopyIcon :size="12" /></button>
              <button title="另存为" @click="saveHistory(item)"><DownloadIcon :size="12" /></button>
              <button title="置顶贴图" @click="handlePinHistory(item)"><PinIcon :size="12" /></button>
              <button title="删除" class="danger" @click="deleteHistory(item)"><Trash2Icon :size="12" /></button>
            </div>
          </div>
        </div>
      </div>
    </div>

    <NotificationArea panel-id="screenshot" />
  </div>
</template>

<script setup>
import { ref, inject, onMounted, onBeforeUnmount, watch, nextTick } from 'vue'
import {
  Scissors as ScissorsIcon,
  Timer as TimerIcon,
  Monitor as MonitorIcon,
  Pin as PinIcon,
  Pipette as PipetteIcon,
  Eye as EyeIcon,
  EyeOff as EyeOffIcon,
  Trash2 as Trash2Icon,
  Settings as SettingsIcon,
  History as HistoryIcon,
  FolderOpen as FolderOpenIcon,
  RefreshCw as RefreshCwIcon,
  Images as ImagesIcon,
  Copy as CopyIcon,
  Download as DownloadIcon,
  Keyboard as KeyboardIcon
} from 'lucide-vue-next'
import { useScreenshot, screenshotCommand } from '@/composables'
import NotificationArea from './NotificationArea.vue'

const confirm = inject('confirm')

const {
  screenshotState,
  loadSettings,
  saveSettings,
  chooseSaveDir,
  clearSaveDir,
  refreshAll,
  loadHotkeys,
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
} = useScreenshot()

const settingsExpanded = ref(false)
const captureBusy = ref(false)
const countdown = ref(0)
let countdownTimer = null

function clearCountdown() {
  if (countdownTimer) {
    clearInterval(countdownTimer)
    countdownTimer = null
  }
}

function startDelay(seconds) {
  if (captureBusy.value || countdown.value > 0) return
  clearCountdown()
  countdown.value = seconds
  countdownTimer = setInterval(async () => {
    if (countdown.value > 1) {
      countdown.value -= 1
      return
    }
    clearCountdown()
    countdown.value = 0
    await handleStartCapture('region')
  }, 1000)
}

async function handleStartCapture(mode = 'region') {
  if (captureBusy.value || countdown.value > 0) return
  captureBusy.value = true
  try {
    await startCapture(mode, 'panel')
  } finally {
    captureBusy.value = false
  }
}

async function handlePinClipboard() {
  if (captureBusy.value) return
  await pinClipboard(false)
}

async function handleColorPick() {
  if (captureBusy.value) return
  await colorPick()
}

async function handleCloseAllPins() {
  if (screenshotState.pins.count === 0) return
  if (confirm) {
    confirm.title = '关闭全部贴图'
    confirm.message = `确定要关闭当前 ${screenshotState.pins.count} 张贴图吗？`
    confirm.onConfirm = () => {
      confirm.visible = false
      closeAllPins()
    }
    confirm.visible = true
  } else {
    await closeAllPins()
  }
}

async function handlePinHistory(item) {
  await pinHistory(item)
}

function handleClearHistory() {
  if (screenshotState.history.length === 0) return
  if (confirm) {
    confirm.title = '清空截图历史'
    confirm.message = `确定要清空全部 ${screenshotState.history.length} 条截图历史吗？本地历史图片将被删除（不影响已另存的文件与当前贴图）。`
    confirm.onConfirm = () => {
      confirm.visible = false
      clearHistory()
    }
    confirm.visible = true
  } else {
    clearHistory()
  }
}

function refreshHotkeys() {
  loadHotkeys()
}

function onWindowFocus() {
  refreshAll()
  loadHotkeys()
}

function onVisibilityChange() {
  if (!document.hidden) {
    refreshAll()
    loadHotkeys()
  }
}

async function handleCommand(cmd) {
  if (!cmd || !cmd.action) return
  await nextTick()
  if (cmd.action === 'capture') {
    if (captureBusy.value || countdown.value > 0) return
    captureBusy.value = true
    try {
      await startCapture('region', 'command')
    } finally {
      captureBusy.value = false
    }
  } else if (cmd.action === 'pin-clipboard') {
    await pinClipboard(true)
  } else if (cmd.action === 'pin-text') {
    await pinText(cmd.payload && cmd.payload.text, true)
  } else if (cmd.action === 'pin-image') {
    await pinImageData(cmd.payload && cmd.payload.dataUrl, true)
  }
}

watch(screenshotCommand, async (cmd) => {
  if (!cmd) return
  screenshotCommand.value = null
  await handleCommand(cmd)
}, { immediate: true, flush: 'post' })

onMounted(async () => {
  warmupCapture()
  await loadSettings()
  await refreshAll()
  loadHotkeys()
  window.addEventListener('focus', onWindowFocus)
  document.addEventListener('visibilitychange', onVisibilityChange)
})

onBeforeUnmount(() => {
  clearCountdown()
  window.removeEventListener('focus', onWindowFocus)
  document.removeEventListener('visibilitychange', onVisibilityChange)
})
</script>
