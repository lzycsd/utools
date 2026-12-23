<template>
  <div class="tool-panel active">
    <div class="input-area"><textarea v-model="input" placeholder="输入文本（支持阿拉伯数字与财务大写金额互转）" class="input-textarea"></textarea></div>
    <div class="button-bar">
      <button class="primary" @click="convert('uppercase')">转为大写</button>
      <button @click="convert('lowercase')">转为小写</button>
      <button @click="convert('capitalize')">首字母大写</button>
      <button :class="{ primary: detectedType }" @click="convertFinancial">
        {{ detectedType === 'financial' ? '↔ 财务大写转数字' : '↔ 转为财务大写' }}
      </button>
      <button @click="input = ''">清空</button>
      <button @click="copyToClipboard">复制</button>
    </div>
    <NotificationArea panel-id="case" />
  </div>
</template>

<script setup>
import { ref, inject, computed, watch } from 'vue'
import NotificationArea from './NotificationArea.vue'
import { arabicToFinancial, financialToArabic, detectFinancialType } from '../utils/formatters.js'
import { pendingText, copyTextToClipboard } from '@/composables'

const input = ref('')
const { recordUsage } = inject('toolUsage')
const { showNotification } = inject('notification')

const detectedType = computed(() => detectFinancialType(input.value))

function applyPendingText() {
  const pending = pendingText.value
  if (!pending || pending.code !== 'case-convert' || typeof pending.text !== 'string') return
  input.value = pending.text
  pendingText.value = null
}
watch(pendingText, applyPendingText, { immediate: true })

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

function convertFinancial() {
  if (!input.value) { showNotification('case', '请输入阿拉伯数字或财务大写金额', 'warning'); return }
  let type = detectFinancialType(input.value)
  if (type === 'arabic') {
    let result = arabicToFinancial(input.value)
    if (result === null) { showNotification('case', '数字超出支持范围或格式无效', 'error'); return }
    input.value = result
    showNotification('case', '已转为财务大写金额', 'success')
  } else if (type === 'financial') {
    let result = financialToArabic(input.value)
    if (result === null) { showNotification('case', '财务大写格式无法识别', 'error'); return }
    input.value = result
    showNotification('case', '已转为阿拉伯数字', 'success')
  } else {
    showNotification('case', '无法识别输入类型，请输入阿拉伯数字或财务大写金额', 'warning')
    return
  }
  recordUsage('case')
}

function copyToClipboard() {
  if (input.value) {
    copyTextToClipboard(input.value).then(() => showNotification('case', '已复制到剪贴板', 'success')).catch(() => showNotification('case', '复制失败', 'error'))
  }
}
</script>
