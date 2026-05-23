<template>
  <div class="tool-panel active">
    <div class="input-area"><textarea v-model="input" placeholder="输入 JSON 数据" class="input-textarea"></textarea></div>
    <div class="button-bar">
      <button class="primary" @click="handle('format')">格式化</button>
      <button @click="handle('minify')">压缩</button>
      <button @click="handle('validate')">校验</button>
      <button @click="handle('escape')">转义</button>
      <button @click="handle('unescape')">反转义</button>
      <button @click="handle('toCsv')">转 CSV</button>
      <button @click="handle('fromCsv')">CSV转JSON</button>
      <button @click="handle('toXml')">转 XML</button>
      <button @click="handle('fromXml')">XML转JSON</button>
      <button @click="handle('toYaml')">转 YAML</button>
      <button @click="handle('fromYaml')">YAML转JSON</button>
      <button @click="input = ''">清空</button>
      <button @click="addDemo">示例数据</button>
      <button @click="copyToClipboard">复制</button>
    </div>
    <NotificationArea panel-id="json" />
  </div>
</template>

<script setup>
import { ref, inject } from 'vue'
import { handleJsonAction } from '@/utils'
import NotificationArea from './NotificationArea.vue'

const input = ref('')
const { recordUsage } = inject('toolUsage')
const { showNotification } = inject('notification')

function handle(action) {
  if (!input.value && action !== 'validate') { showNotification('json', '请输入 JSON 数据', 'warning'); return }
  try {
    const result = handleJsonAction(action, input.value)
    if (action === 'validate') {
      recordUsage('json')
      showNotification('json', result.message, result.success ? 'success' : 'error')
    } else {
      input.value = result
      recordUsage('json')
      showNotification('json', '操作完成', 'success')
    }
  } catch (e) {
    showNotification('json', '操作失败: ' + e.message, 'error')
  }
}

function addDemo() {
  input.value = '{"name":"DevClaw","version":"1.0.2","features":["大小写转换","格式化工具","Base64编码","时间戳转换"],"author":"lzycs"}'
}

function copyToClipboard() {
  if (input.value) {
    navigator.clipboard.writeText(input.value).then(() => showNotification('json', '已复制到剪贴板', 'success')).catch(() => showNotification('json', '复制失败', 'error'))
  }
}
</script>
