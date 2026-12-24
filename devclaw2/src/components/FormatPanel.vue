<template>
  <div class="tool-panel active">
    <div class="input-area"><textarea v-model="input" :placeholder="placeholder" class="input-textarea"></textarea></div>
    <div class="button-bar">
      <button class="primary" @click="handleFormat('format')">格式化</button>
      <button @click="handleFormat('minify')">压缩</button>
      <button @click="input = ''">清空</button>
      <button @click="addDemo">示例数据</button>
      <button @click="copyToClipboard">复制</button>
    </div>
    <NotificationArea panel-id="format" />
  </div>
</template>

<script setup>
import { ref, computed, inject, watch } from 'vue'
import { formatJs, formatCss, formatXml, formatSql, formatHtml, formatSimple, formatBrace } from '@/utils'
import { copyTextToClipboard, pendingText } from '@/composables'
import NotificationArea from './NotificationArea.vue'

const props = defineProps({ subTool: String })
const emit = defineEmits(['update:subTool'])

const input = ref('')
const { recordUsage } = inject('toolUsage')
const { showNotification } = inject('notification')

const currentTool = computed(() => {
  if (!props.subTool) return 'js'
  return props.subTool.replace(/Tool$/, '')
})

function applyPendingText() {
  const pending = pendingText.value
  if (!pending || typeof pending.text !== 'string' || !pending.code.startsWith('format-')) return
  input.value = pending.text
  pendingText.value = null
}
watch(pendingText, applyPendingText, { immediate: true, flush: 'post' })

const placeholder = computed(() => {
  const map = { js: '输入JS', 'js-obfuscate': '输入JS', css: '输入CSS', xml: '输入XML', sql: '输入SQL', python: '输入Python', vbscript: '输入VBScript', ruby: '输入Ruby', perl: '输入Perl', csharp: '输入C#', java: '输入Java', php: '输入PHP', c: '输入C语言', html: '输入HTML' }
  return map[currentTool.value] || '输入文本'
})

function handleFormat(action) {
  if (!input.value) { showNotification('format', '请输入文本', 'warning'); return }
  try {
    const tool = currentTool.value
    switch (tool) {
      case 'js': input.value = formatJs(input.value, action); break
      case 'js-obfuscate': input.value = formatJs(input.value, 'obfuscate'); break
      case 'css': input.value = formatCss(input.value, action); break
      case 'xml': input.value = formatXml(input.value, action); break
      case 'sql': input.value = formatSql(input.value, action); break
      case 'html': input.value = formatHtml(input.value, action); break
      case 'python': case 'ruby': input.value = formatSimple(input.value); break
      case 'perl': case 'csharp': case 'java': case 'c': case 'php': case 'vbscript': input.value = formatBrace(input.value); break
      default: break
    }
    recordUsage(tool)
    showNotification('format', '格式化完成', 'success')
  } catch (e) {
    showNotification('format', '格式化失败，请检查输入: ' + e.message, 'error')
  }
}

function addDemo() {
  const demos = {
    js: "document.addEventListener('DOMContentLoaded', function() { var data = {name: 'John', age: 30}; console.log(data); });",
    css: 'body { margin: 0; padding: 0; } .container { width: 100%; height: 100%; }',
    xml: '<root><item id="1">First</item><item id="2">Second</item></root>',
    sql: "SELECT u.name,u.email,o.order_id FROM users u LEFT JOIN orders o ON u.id=o.user_id WHERE u.status='active' ORDER BY o.total DESC LIMIT 100",
    html: '<html><head><title>Test</title></head><body><h1>Hello</h1><p>World</p></body></html>',
    python: 'def hello(): print("Hello") for i in range(5): print(i)',
  }
  input.value = demos[currentTool.value] || '输入文本'
}

function copyToClipboard() {
  if (input.value) {
    copyTextToClipboard(input.value).then(() => showNotification('format', '已复制到剪贴板', 'success')).catch(() => showNotification('format', '复制失败', 'error'))
  }
}
</script>
