import { reactive } from 'vue'
import { useUtools } from './useUtools'
import { useNotification } from './useNotification'
import { useToolUsage } from './useToolUsage'

const { dbGet, dbPut } = useUtools()
const { showNotification } = useNotification()
const { recordUsage } = useToolUsage()

const ROUTE_STORAGE_KEY = 'devClawRouteProjects'

const routeState = reactive({
  projects: [],
  activeProjectId: null,
  loaded: false
})

const routeStatuses = reactive({})

let dbPullRegistered = false
let cloudPullTimer = null

function genId(prefix) {
  return prefix + '_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6)
}

export function isValidIPv4(value) {
  const v = String(value || '').trim()
  const parts = v.split('.')
  if (parts.length !== 4) return false
  return parts.every(p => /^\d{1,3}$/.test(p) && Number(p) >= 0 && Number(p) <= 255)
}

function routeKey(route) {
  return `${route.dest}|${route.mask}|${route.gateway}`
}

function validateRouteData(data) {
  const dest = String(data && data.dest || '').trim()
  const mask = String(data && data.mask || '').trim()
  const gateway = String(data && data.gateway || '').trim()
  if (!dest) return { error: '请输入目标网段' }
  if (!isValidIPv4(dest)) return { error: '目标网段格式不正确，例如 10.0.0.0' }
  if (!mask) return { error: '请输入子网掩码' }
  if (!isValidIPv4(mask)) return { error: '子网掩码格式不正确，例如 255.255.0.0' }
  if (!gateway) return { error: '请输入网关' }
  if (!isValidIPv4(gateway)) return { error: '网关格式不正确，例如 192.168.1.1' }
  return { error: '', dest, mask, gateway }
}

export function routeCommandText(route) {
  return `route add ${route.dest} mask ${route.mask} ${route.gateway}`
}

export function parseRouteLines(text) {
  const routes = []
  const errors = []
  const lines = String(text || '').split(/\r?\n/)
  lines.forEach((raw, index) => {
    const lineNo = index + 1
    let line = raw.trim()
    if (!line || line.startsWith('#')) return

    let note = ''
    const hashIndex = line.indexOf('#')
    if (hashIndex !== -1) {
      note = line.slice(hashIndex + 1).trim()
      line = line.slice(0, hashIndex).trim()
      if (!line) return
    }

    let tokens = line.split(/\s+/).filter(Boolean)
    if (tokens.length && /^route(\.exe)?$/i.test(tokens[0])) tokens = tokens.slice(1)
    tokens = tokens.filter(t => !t.startsWith('-'))
    if (tokens.length && /^add$/i.test(tokens[0])) tokens = tokens.slice(1)
    tokens = tokens.filter(t => !t.startsWith('-'))

    let dest, mask, gateway
    if (tokens.length >= 4 && /^mask$/i.test(tokens[1])) {
      dest = tokens[0]
      mask = tokens[2]
      gateway = tokens[3]
    } else if (tokens.length >= 3) {
      dest = tokens[0]
      mask = tokens[1]
      gateway = tokens[2]
    } else {
      errors.push(`第${lineNo}行：无法解析「${raw.trim()}」`)
      return
    }

    if (!isValidIPv4(dest)) {
      errors.push(`第${lineNo}行：目标网段格式不正确（${dest}）`)
      return
    }
    if (!isValidIPv4(mask)) {
      errors.push(`第${lineNo}行：子网掩码格式不正确（${mask}）`)
      return
    }
    if (!isValidIPv4(gateway)) {
      errors.push(`第${lineNo}行：网关格式不正确（${gateway}）`)
      return
    }
    routes.push({ dest, mask, gateway, note })
  })
  return { routes, errors }
}

function normalizeProject(raw) {
  const routes = Array.isArray(raw && raw.routes) ? raw.routes : []
  return {
    id: raw && raw.id ? String(raw.id) : genId('p'),
    name: raw && raw.name ? String(raw.name) : '未命名项目',
    createdAt: raw && raw.createdAt ? raw.createdAt : Date.now(),
    routes: routes.map(r => ({
      id: r && r.id ? String(r.id) : genId('r'),
      dest: String(r && r.dest || ''),
      mask: String(r && r.mask || ''),
      gateway: String(r && r.gateway || ''),
      note: String(r && r.note || '')
    }))
  }
}

function findProject(projectId) {
  return routeState.projects.find(p => p.id === projectId) || null
}

function readStoredRoutes() {
  const data = dbGet(ROUTE_STORAGE_KEY)
  const projects = data && Array.isArray(data.projects) ? data.projects.map(normalizeProject) : []
  routeState.projects.splice(0, routeState.projects.length, ...projects)
  const validActive = data && data.activeProjectId && projects.some(p => p.id === data.activeProjectId)
  routeState.activeProjectId = validActive ? data.activeProjectId : (projects[0]?.id || null)
  routeState.loaded = true
}

function initRouteSync() {
  if (dbPullRegistered) return
  try {
    const utools = typeof window !== 'undefined' ? window.utools : null
    if (!utools) return
    if (typeof utools.onDbPull === 'function') {
      utools.onDbPull(() => {
        readStoredRoutes()
      })
      dbPullRegistered = true
    }
  } catch (e) {}
}

function waitForCloudPull(attempt) {
  try {
    const utools = typeof window !== 'undefined' ? window.utools : null
    const db = utools && utools.db
    if (!db || typeof db.replicateStateFromCloud !== 'function') return
    const state = db.replicateStateFromCloud()
    if (state === 1 && attempt < 30) {
      if (cloudPullTimer) clearTimeout(cloudPullTimer)
      cloudPullTimer = setTimeout(() => {
        cloudPullTimer = null
        waitForCloudPull(attempt + 1)
      }, 500)
    } else if (attempt > 0 && state === 0) {
      readStoredRoutes()
    }
  } catch (e) {}
}

function loadRoutes() {
  initRouteSync()
  readStoredRoutes()
  waitForCloudPull(0)
}

function saveRoutes() {
  dbPut(ROUTE_STORAGE_KEY, {
    projects: routeState.projects.map(p => ({
      id: p.id,
      name: p.name,
      createdAt: p.createdAt,
      routes: p.routes.map(r => ({
        id: r.id,
        dest: r.dest,
        mask: r.mask,
        gateway: r.gateway,
        note: r.note
      }))
    })),
    activeProjectId: routeState.activeProjectId
  })
}

function setActiveProject(projectId) {
  if (!findProject(projectId)) return
  routeState.activeProjectId = projectId
  saveRoutes()
}

function importRoutes(projectId, text) {
  const project = findProject(projectId)
  if (!project) return { added: 0, skipped: 0, errors: ['项目不存在'] }
  const { routes, errors } = parseRouteLines(text)
  const existing = new Set(project.routes.map(routeKey))
  let added = 0
  let skipped = 0
  routes.forEach(r => {
    const key = routeKey(r)
    if (existing.has(key)) {
      skipped++
      return
    }
    existing.add(key)
    project.routes.push({ id: genId('r'), ...r })
    added++
  })
  if (added > 0) saveRoutes()
  return { added, skipped, errors }
}

function createProject(name, initialText = '') {
  const trimmed = String(name || '').trim()
  if (!trimmed) return { ok: false, error: '请输入项目名称' }
  if (routeState.projects.some(p => p.name === trimmed)) return { ok: false, error: '已存在同名项目' }
  const project = {
    id: genId('p'),
    name: trimmed,
    createdAt: Date.now(),
    routes: []
  }
  routeState.projects.push(project)
  routeState.activeProjectId = project.id
  saveRoutes()
  let importResult = null
  if (initialText && initialText.trim()) {
    importResult = importRoutes(project.id, initialText)
  }
  return { ok: true, project, importResult }
}

function renameProject(projectId, name) {
  const trimmed = String(name || '').trim()
  if (!trimmed) return { ok: false, error: '请输入项目名称' }
  if (routeState.projects.some(p => p.id !== projectId && p.name === trimmed)) {
    return { ok: false, error: '已存在同名项目' }
  }
  const project = findProject(projectId)
  if (!project) return { ok: false, error: '项目不存在' }
  project.name = trimmed
  saveRoutes()
  return { ok: true }
}

function deleteProject(projectId) {
  const index = routeState.projects.findIndex(p => p.id === projectId)
  if (index === -1) return
  const [removed] = routeState.projects.splice(index, 1)
  removed.routes.forEach(r => { delete routeStatuses[r.id] })
  if (routeState.activeProjectId === projectId) {
    routeState.activeProjectId = routeState.projects[0]?.id || null
  }
  saveRoutes()
}

function addRoute(projectId, data) {
  const project = findProject(projectId)
  if (!project) return { ok: false, error: '项目不存在' }
  const validated = validateRouteData(data)
  if (validated.error) return { ok: false, error: validated.error }
  const candidate = { dest: validated.dest, mask: validated.mask, gateway: validated.gateway }
  if (project.routes.some(r => routeKey(r) === routeKey(candidate))) {
    return { ok: false, error: '该项目已存在相同的路由命令' }
  }
  const route = {
    id: genId('r'),
    dest: candidate.dest,
    mask: candidate.mask,
    gateway: candidate.gateway,
    note: String(data && data.note || '').trim()
  }
  project.routes.push(route)
  saveRoutes()
  return { ok: true, route }
}

function updateRoute(projectId, routeId, data) {
  const project = findProject(projectId)
  if (!project) return { ok: false, error: '项目不存在' }
  const route = project.routes.find(r => r.id === routeId)
  if (!route) return { ok: false, error: '路由不存在' }
  const validated = validateRouteData(data)
  if (validated.error) return { ok: false, error: validated.error }
  const candidate = { dest: validated.dest, mask: validated.mask, gateway: validated.gateway }
  if (project.routes.some(r => r.id !== routeId && routeKey(r) === routeKey(candidate))) {
    return { ok: false, error: '该项目已存在相同的路由命令' }
  }
  route.dest = candidate.dest
  route.mask = candidate.mask
  route.gateway = candidate.gateway
  route.note = String(data && data.note || '').trim()
  delete routeStatuses[routeId]
  saveRoutes()
  return { ok: true }
}

function deleteRoute(projectId, routeId) {
  const project = findProject(projectId)
  if (!project) return
  const index = project.routes.findIndex(r => r.id === routeId)
  if (index === -1) return
  project.routes.splice(index, 1)
  delete routeStatuses[routeId]
  saveRoutes()
}

function checkEnv() {
  if (typeof window.utoolsApi === 'undefined' || !window.utoolsApi.runRouteCommand) {
    return 'utoolsApi 不可用，请在 uTools 环境中运行本工具'
  }
  try {
    if (window.utools && typeof window.utools.isWindows === 'function' && !window.utools.isWindows()) {
      return '路由设置仅支持 Windows 系统'
    }
  } catch (e) {}
  return ''
}

function runRoute(route, action) {
  const envError = checkEnv()
  if (envError) {
    routeStatuses[route.id] = { type: 'error', message: envError, time: Date.now() }
    return { success: false, message: envError }
  }
  let result
  try {
    result = window.utoolsApi.runRouteCommand({
      action,
      dest: route.dest,
      mask: route.mask,
      gateway: route.gateway
    })
  } catch (e) {
    result = { success: false, message: '执行失败：' + e.message }
  }
  const success = !!(result && result.success)
  let message
  if (success) {
    message = action === 'add' ? '路由已生效（重启后失效）' : '路由已从系统路由表移除'
  } else {
    message = (result && result.message) || (action === 'add' ? '路由执行失败' : '路由撤销失败')
  }
  routeStatuses[route.id] = { type: success ? 'success' : 'error', message, time: Date.now() }
  return { success, message }
}

function runRouteBatch(routes, action) {
  const envError = checkEnv()
  if (envError) {
    routes.forEach(route => {
      routeStatuses[route.id] = { type: 'error', message: envError, time: Date.now() }
    })
    return routes.map(() => ({ success: false, message: envError }))
  }
  let rawResults
  try {
    const api = window.utoolsApi
    if (typeof api.runRouteCommands === 'function') {
      rawResults = api.runRouteCommands(routes.map(route => ({
        action,
        dest: route.dest,
        mask: route.mask,
        gateway: route.gateway
      })))
    } else {
      rawResults = routes.map(route => api.runRouteCommand({
        action,
        dest: route.dest,
        mask: route.mask,
        gateway: route.gateway
      }))
    }
  } catch (e) {
    rawResults = routes.map(() => ({ success: false, message: '执行失败：' + e.message }))
  }
  return routes.map((route, index) => {
    const result = (rawResults && rawResults[index]) || { success: false, message: '执行失败' }
    const success = !!result.success
    let message
    if (success) {
      message = action === 'add' ? '路由已生效（重启后失效）' : '路由已从系统路由表移除'
    } else {
      message = result.message || (action === 'add' ? '路由执行失败' : '路由撤销失败')
    }
    routeStatuses[route.id] = { type: success ? 'success' : 'error', message, time: Date.now() }
    return { success, message }
  })
}

function executeRoute(route) {
  const result = runRoute(route, 'add')
  if (result.success) recordUsage('route')
  return result
}

function revokeRoute(route) {
  return runRoute(route, 'delete')
}

function executeProjectRoutes(projectId) {
  const project = findProject(projectId)
  if (!project || project.routes.length === 0) {
    showNotification('route', '该项目还没有路由命令', 'warning')
    return { successCount: 0, failCount: 0, total: 0 }
  }
  const envError = checkEnv()
  if (envError) {
    showNotification('route', envError, 'error')
    return { successCount: 0, failCount: project.routes.length, total: project.routes.length }
  }
  const batchResults = runRouteBatch(project.routes, 'add')
  let successCount = 0
  let failCount = 0
  let firstError = ''
  batchResults.forEach(result => {
    if (result.success) {
      successCount++
    } else {
      failCount++
      if (!firstError) firstError = result.message
    }
  })
  if (successCount > 0) recordUsage('route')
  if (failCount === 0) {
    showNotification('route', `项目「${project.name}」执行完成：成功 ${successCount} 条路由`, 'success')
  } else {
    const detail = firstError ? `（${firstError}）` : ''
    showNotification(
      'route',
      `项目「${project.name}」执行完成：成功 ${successCount} 条，失败 ${failCount} 条${detail}`,
      successCount > 0 ? 'warning' : 'error'
    )
  }
  return { successCount, failCount, total: project.routes.length }
}

function revokeProjectRoutes(projectId) {
  const project = findProject(projectId)
  if (!project || project.routes.length === 0) {
    showNotification('route', '该项目还没有路由命令', 'warning')
    return { successCount: 0, failCount: 0, total: 0 }
  }
  const envError = checkEnv()
  if (envError) {
    showNotification('route', envError, 'error')
    return { successCount: 0, failCount: project.routes.length, total: project.routes.length }
  }
  const batchResults = runRouteBatch(project.routes, 'delete')
  let successCount = 0
  let failCount = 0
  let firstError = ''
  batchResults.forEach(result => {
    if (result.success) {
      successCount++
    } else {
      failCount++
      if (!firstError) firstError = result.message
    }
  })
  if (failCount === 0) {
    showNotification('route', `项目「${project.name}」已撤销全部路由：成功 ${successCount} 条`, 'success')
  } else {
    const detail = firstError ? `（${firstError}）` : ''
    showNotification(
      'route',
      `项目「${project.name}」撤销完成：成功 ${successCount} 条，失败 ${failCount} 条${detail}`,
      successCount > 0 ? 'warning' : 'error'
    )
  }
  return { successCount, failCount, total: project.routes.length }
}

function getRouteStatus(routeId) {
  return routeStatuses[routeId] || null
}

function fetchRouteTable() {
  if (typeof window.utoolsApi === 'undefined' || typeof window.utoolsApi.getRouteTable !== 'function') {
    return { success: false, message: 'utoolsApi 不可用，请在 uTools 环境中运行本工具', output: '' }
  }
  try {
    return window.utoolsApi.getRouteTable()
  } catch (e) {
    return { success: false, message: '读取路由表失败：' + e.message, output: '' }
  }
}

function formatRouteTime(ts) {
  const d = new Date(ts)
  const pad = n => String(n).padStart(2, '0')
  return `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`
}

export function useRoutes() {
  return {
    routeState,
    loadRoutes,
    saveRoutes,
    setActiveProject,
    createProject,
    renameProject,
    deleteProject,
    addRoute,
    updateRoute,
    deleteRoute,
    importRoutes,
    executeRoute,
    revokeRoute,
    executeProjectRoutes,
    revokeProjectRoutes,
    getRouteStatus,
    fetchRouteTable,
    formatRouteTime,
    routeCommandText
  }
}
