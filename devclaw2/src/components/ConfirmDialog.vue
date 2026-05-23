<template>
  <div class="dialog-overlay">
    <div class="dialog-box">
      <div class="dialog-title">{{ title }}</div>
      <div class="dialog-message">{{ message }}</div>
      <div class="dialog-actions">
        <button class="dialog-btn" @click="$emit('cancel')">取消</button>
        <button class="dialog-btn dialog-btn-danger" @click="$emit('confirm', true)">确定</button>
      </div>
    </div>
  </div>
</template>

<script setup>
defineProps({ title: String, message: String })
defineEmits(['confirm', 'cancel'])
</script>
