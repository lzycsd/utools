<template>
  <div v-if="notification?.visible" class="notification-area show" :class="notification.type">
    {{ notification.message }}
  </div>
</template>

<script setup>
import { computed, inject } from 'vue'

const props = defineProps({ panelId: String })
const { notifications } = inject('notification')
const notification = computed(() => notifications[props.panelId])
</script>
