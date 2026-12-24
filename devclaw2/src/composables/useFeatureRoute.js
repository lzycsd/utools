import { ref } from 'vue'
import { dispatchScreenshotCommand } from './useScreenshot'

export const activeTool = ref('json')
export const activeSubTool = ref(null)
export const pendingText = ref(null)

export const FEATURE_ROUTE_MAP = {
  'case-convert': { tool: 'case', sub: null },
  'format-js': { tool: 'format', sub: 'jsTool' },
  'format-js-obfuscate': { tool: 'format', sub: 'js-obfuscateTool' },
  'format-css': { tool: 'format', sub: 'cssTool' },
  'format-xml': { tool: 'format', sub: 'xmlTool' },
  'format-sql': { tool: 'format', sub: 'sqlTool' },
  'format-python': { tool: 'format', sub: 'pythonTool' },
  'format-html': { tool: 'format', sub: 'htmlTool' },
  'format-java': { tool: 'format', sub: 'javaTool' },
  'format-csharp': { tool: 'format', sub: 'csharpTool' },
  'format-php': { tool: 'format', sub: 'phpTool' },
  'format-c': { tool: 'format', sub: 'cTool' },
  'format-ruby': { tool: 'format', sub: 'rubyTool' },
  'format-perl': { tool: 'format', sub: 'perlTool' },
  'format-vbscript': { tool: 'format', sub: 'vbscriptTool' },
  'json-tools': { tool: 'json', sub: null },
  'base64': { tool: 'base64', sub: null },
  'timestamp': { tool: 'timestamp', sub: null },
  'hosts-manager': { tool: 'hosts', sub: null },
  'route-manager': { tool: 'route', sub: null },
  'screenshot': { tool: 'screenshot', sub: null },
  'screenshot-pin': { tool: 'screenshot', sub: null }
}

export function applyFeatureRoute(code) {
  const route = FEATURE_ROUTE_MAP[code]
  if (route) {
    activeTool.value = route.tool
    activeSubTool.value = route.sub
  }
}

export function handlePluginEnter(action) {
  if (!action || !action.code) return
  applyFeatureRoute(action.code)
  if (action.code === 'screenshot') {
    dispatchScreenshotCommand('capture')
  } else if (action.code === 'screenshot-pin') {
    if (action.type === 'img' && typeof action.payload === 'string' && action.payload) {
      dispatchScreenshotCommand('pin-image', { dataUrl: action.payload })
    } else if (action.type === 'over' && typeof action.payload === 'string' && action.payload) {
      dispatchScreenshotCommand('pin-text', { text: action.payload })
    } else {
      dispatchScreenshotCommand('pin-clipboard')
    }
  }
  if (action.code !== 'screenshot-pin' && (action.type === 'over' || action.type === 'regex') && typeof action.payload === 'string') {
    pendingText.value = { code: action.code, text: action.payload, time: Date.now() }
  }
}

