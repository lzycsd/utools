<template>
  <div class="tool-panel active">
    <div class="input-area"><textarea v-model="input" placeholder="输入时间戳(如: 1704038400)或日期(如: 2024-01-01 00:00:00)" class="input-textarea"></textarea></div>
    <div class="button-bar">
      <button class="primary" @click="getCurrent">获取当前时间</button>
      <button @click="convert">互转</button>
      <button @click="input = ''">清空</button>
      <button @click="input = '1704038400'">示例数据</button>
      <button @click="copyToClipboard">复制</button>
    </div>
    <NotificationArea panel-id="timestamp" />
  </div>
</template>

<script setup>
import { ref, inject, watch } from 'vue'
import NotificationArea from './NotificationArea.vue'
import { pendingText, copyTextToClipboard } from '@/composables'

const input = ref('')
const { recordUsage } = inject('toolUsage')
const { showNotification } = inject('notification')

function applyPendingText() {
  const pending = pendingText.value
  if (!pending || pending.code !== 'timestamp' || typeof pending.text !== 'string') return
  input.value = pending.text
  pendingText.value = null
}
watch(pendingText, applyPendingText, { immediate: true })

function getCurrent() {
  const now = Date.now()
  const date = new Date(now)
  const pad = (n) => String(n).padStart(2, '0')
  input.value = `当前时间戳(秒): ${Math.floor(now / 1000)}\n当前时间戳(毫秒): ${now}\n本地时间: ${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}\nUTC时间: ${date.toUTCString()}`
  recordUsage('timestamp')
  showNotification('timestamp', '已获取当前时间信息', 'success')
}

function convert() {
  if (!input.value) { showNotification('timestamp', '请输入时间戳或日期', 'warning'); return }
  const value = input.value.trim().split('\n')[0].trim()
  const timestamp = parseInt(value)
  if (!isNaN(timestamp) && /^\d{10,13}$/.test(value)) {
    const ts = value.length === 10 ? timestamp * 1000 : timestamp
    const date = new Date(ts)
    const pad = (n) => String(n).padStart(2, '0')
    input.value = `时间戳(秒): ${Math.floor(ts / 1000)}\n时间戳(毫秒): ${ts}\n本地时间: ${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}\nUTC时间: ${date.toUTCString()}`
  } else {
    const date = new Date(value)
    if (!isNaN(date.getTime())) {
      input.value = `时间戳(秒): ${Math.floor(date.getTime() / 1000)}\n时间戳(毫秒): ${date.getTime()}\n本地时间: ${value}\nUTC时间: ${date.toUTCString()}`
    } else {
      showNotification('timestamp', '无法识别输入，请输入有效的时间戳或日期', 'error')
      return
    }
  }
  recordUsage('timestamp')
  showNotification('timestamp', '转换完成', 'success')
}

function copyToClipboard() {
  if (input.value) {
    copyTextToClipboard(input.value).then(() => showNotification('timestamp', '已复制到剪贴板', 'success')).catch(() => showNotification('timestamp', '复制失败', 'error'))
  }
}
</script>
