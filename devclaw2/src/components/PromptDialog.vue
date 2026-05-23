<template>
  <div class="dialog-overlay">
    <div class="dialog-box">
      <div class="dialog-title">{{ title }}</div>
      <input type="text" class="dialog-input" :value="defaultValue" @input="$emit('update:modelValue', $event.target.value)" @keydown.enter="confirm" ref="inputRef" />
      <div class="dialog-actions">
        <button class="dialog-btn" @click="$emit('cancel')">取消</button>
        <button class="dialog-btn dialog-btn-primary" @click="confirm">确定</button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'

const props = defineProps({ title: String, defaultValue: { type: String, default: '' } })
const emit = defineEmits(['confirm', 'cancel'])
const inputRef = ref(null)

onMounted(() => {
  if (inputRef.value) { inputRef.value.focus(); if (props.defaultValue) inputRef.value.select() }
})

function confirm() {
  emit('confirm', inputRef.value?.value)
}
</script>
