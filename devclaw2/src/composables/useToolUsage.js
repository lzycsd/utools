import { reactive } from 'vue'
import { useUtools } from './useUtools'

const toolUsageData = reactive({})

export function useToolUsage() {
  const { dbGet, dbPut } = useUtools()

  function loadToolUsage() {
    const data = dbGet('devClawToolUsage')
    if (data) {
      Object.assign(toolUsageData, data)
    }
  }

  function recordUsage(toolId) {
    toolUsageData[toolId] = (toolUsageData[toolId] || 0) + 1
    dbPut('devClawToolUsage', { ...toolUsageData })
  }

  function getUsageCount(toolId) {
    return toolUsageData[toolId] || 0
  }

  return { toolUsageData, loadToolUsage, recordUsage, getUsageCount }
}
