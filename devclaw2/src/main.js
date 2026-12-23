import { createApp } from 'vue'
import App from './App.vue'
import './styles/global.css'
import { handlePluginEnter } from './composables/useFeatureRoute'
import { registerAiTools } from './utils/aiTools'

if (window.utools && window.utools.onPluginEnter) {
  window.utools.onPluginEnter(handlePluginEnter)
}
registerAiTools()

createApp(App).mount('#app')
