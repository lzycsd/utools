<template>
  <div class="tool-panel active">
    <div class="input-area"><textarea v-model="input" placeholder="输入文本" class="input-textarea"></textarea></div>
    <div class="button-bar">
      <button class="primary" @click="encode">Base64编码</button>
      <button @click="decode">Base64解码</button>
      <button @click="input = ''">清空</button>
      <button @click="input = 'Hello World! 你好世界！'">示例数据</button>
      <button @click="copyToClipboard">复制</button>
    </div>
    <NotificationArea panel-id="base64" />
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
  if (!pending || pending.code !== 'base64' || typeof pending.text !== 'string') return
  input.value = pending.text
  pendingText.value = null
}
watch(pendingText, applyPendingText, { immediate: true })

function encode() {
  if (!input.value) { showNotification('base64', '请输入文本', 'warning'); return }
  try { input.value = btoa(unescape(encodeURIComponent(input.value))); recordUsage('base64'); showNotification('base64', '编码完成', 'success') }
  catch (e) { showNotification('base64', '编码失败', 'error') }
}

function decode() {
  if (!input.value) { showNotification('base64', '请输入文本', 'warning'); return }
  try { input.value = decodeURIComponent(escape(atob(input.value))); recordUsage('base64'); showNotification('base64', '解码完成', 'success') }
  catch (e) { showNotification('base64', '解码失败，请检查输入', 'error') }
}

function copyToClipboard() {
  if (input.value) {
    copyTextToClipboard(input.value).then(() => showNotification('base64', '已复制到剪贴板', 'success')).catch(() => showNotification('base64', '复制失败', 'error'))
  }
}
</script>
