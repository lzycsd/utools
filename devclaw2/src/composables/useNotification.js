import { reactive } from 'vue'

const notifications = reactive({})
const timers = {}

export function useNotification() {
  function showNotification(panelId, message, type = 'info') {
    if (!notifications[panelId]) {
      notifications[panelId] = reactive({ message: '', type: 'info', visible: false })
    }
    if (timers[panelId]) {
      clearTimeout(timers[panelId])
      timers[panelId] = null
    }
    notifications[panelId].message = message
    notifications[panelId].type = type
    notifications[panelId].visible = true
    timers[panelId] = setTimeout(() => {
      notifications[panelId].visible = false
      timers[panelId] = null
    }, 15000)
  }

  function clearNotification(panelId) {
    if (notifications[panelId]) {
      notifications[panelId].visible = false
    }
    if (timers[panelId]) {
      clearTimeout(timers[panelId])
      timers[panelId] = null
    }
  }

  return { notifications, showNotification, clearNotification }
}
