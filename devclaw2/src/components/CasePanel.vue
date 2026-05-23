<template>
  <div class="tool-panel active">
    <div class="input-area"><textarea v-model="input" placeholder="输入文本" class="input-textarea"></textarea></div>
    <div class="button-bar">
      <button class="primary" @click="convert('uppercase')">转为大写</button>
      <button @click="convert('lowercase')">转为小写</button>
      <button @click="convert('capitalize')">首字母大写</button>
      <button @click="input = ''">清空</button>
      <button @click="copyToClipboard">复制</button>
    </div>
    <NotificationArea panel-id="case" />
  </div>
</template>

<script setup>
import { ref, inject } from 'vue'
import NotificationArea from './NotificationArea.vue'

const input = ref('')
const { recordUsage } = inject('toolUsage')
const { showNotification } = inject('notification')

function convert(type) {
  if (!input.value) { showNotification('case', '请输入文本', 'warning'); return }
  switch (type) {
    case 'uppercase': input.value = input.value.toUpperCase(); break
    case 'lowercase': input.value = input.value.toLowerCase(); break
    case 'capitalize': input.value = input.value.split(' ').map(w => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()).join(' '); break
  }
  recordUsage('case')
  showNotification('case', '转换完成', 'success')
}

function copyToClipboard() {
  if (input.value) {
    navigator.clipboard.writeText(input.value).then(() => showNotification('case', '已复制到剪贴板', 'success')).catch(() => showNotification('case', '复制失败', 'error'))
  }
}
</script>
