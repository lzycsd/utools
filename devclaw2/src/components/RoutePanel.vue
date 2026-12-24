<template>
  <div class="tool-panel active route-panel" data-panel="route">
    <div class="route-layout">
      <aside class="route-sidebar">
        <div class="route-sidebar-header">
          <span class="route-sidebar-title">项目列表</span>
          <button class="route-new-project-btn" @click="openCreateProject"><PlusIcon :size="12" /> 新建</button>
        </div>
        <div class="route-project-list">
          <div
            v-for="project in routeState.projects"
            :key="project.id"
            class="route-project-item"
            :class="{ active: project.id === routeState.activeProjectId }"
            @click="selectProject(project.id)"
          >
            <span class="route-project-name" :title="project.name">{{ project.name }}</span>
            <span class="route-project-count">{{ project.routes.length }}</span>
            <span class="route-project-actions">
              <button class="route-project-action-btn" title="重命名项目" @click.stop="openRenameProject(project)"><PencilIcon :size="11" /></button>
              <button class="route-project-action-btn danger" title="删除项目" @click.stop="confirmDeleteProject(project)"><Trash2Icon :size="11" /></button>
            </span>
          </div>
          <div v-if="routeState.projects.length === 0" class="route-sidebar-empty">暂无项目</div>
        </div>
      </aside>

      <section class="route-content">
        <template v-if="activeProject">
          <div class="route-toolbar">
            <div class="route-toolbar-title">
              <span class="route-toolbar-name">{{ activeProject.name }}</span>
              <span class="route-toolbar-count">{{ activeProject.routes.length }} 条路由</span>
            </div>
            <div class="route-toolbar-actions">
              <button class="route-btn" @click="openAddRoute"><PlusIcon :size="12" /> 新增路由</button>
              <button class="route-btn" @click="openImport"><ClipboardPasteIcon :size="12" /> 批量导入</button>
              <button class="route-btn primary" :disabled="activeProject.routes.length === 0" @click="handleExecuteAll"><PlayIcon :size="12" /> 执行全部</button>
              <button class="route-btn" :disabled="activeProject.routes.length === 0" @click="handleRevokeAll"><Undo2Icon :size="12" /> 撤销全部</button>
              <button class="route-btn" @click="openRouteTable"><TableIcon :size="12" /> 查看路由表</button>
            </div>
          </div>
          <div class="route-hint">
            执行命令：<code>route add &lt;目标网段&gt; mask &lt;掩码&gt; &lt;网关&gt;</code>（不带 -p，重启后失效；无管理员权限时会自动弹出 UAC 确认，点击「是」即可）
            <div class="route-sync-hint" :class="{ warning: syncHintWarning }">{{ syncHint }}</div>
          </div>
          <div class="route-list">
            <div v-for="route in activeProject.routes" :key="route.id" class="route-card">
              <div class="route-card-info">
                <div class="route-card-command">
                  <span class="route-cmd-prefix">route add</span>
                  <span class="route-cmd-value">{{ route.dest }}</span>
                  <span class="route-cmd-prefix">mask</span>
                  <span class="route-cmd-value">{{ route.mask }}</span>
                  <span class="route-cmd-value">{{ route.gateway }}</span>
                </div>
                <div v-if="route.note || statusOf(route.id)" class="route-card-meta">
                  <span v-if="route.note" class="route-note">{{ route.note }}</span>
                  <span v-if="statusOf(route.id)" class="route-status" :class="statusOf(route.id).type">
                    <CircleCheckIcon v-if="statusOf(route.id).type === 'success'" :size="12" />
                    <AlertTriangleIcon v-else :size="12" />
                    <span>{{ statusOf(route.id).message }}</span>
                    <span class="route-status-time">{{ formatRouteTime(statusOf(route.id).time) }}</span>
                  </span>
                </div>
              </div>
              <div class="route-card-actions">
                <button class="route-icon-btn primary" title="执行此路由（route add）" @click="handleExecuteRoute(route)"><PlayIcon :size="12" /></button>
                <button class="route-icon-btn" title="撤销此路由（route delete）" @click="handleRevokeRoute(route)"><Undo2Icon :size="12" /></button>
                <button class="route-icon-btn" title="编辑" @click="openEditRoute(route)"><PencilIcon :size="12" /></button>
                <button class="route-icon-btn danger" title="删除配置" @click="confirmDeleteRoute(route)"><Trash2Icon :size="12" /></button>
              </div>
            </div>
            <div v-if="activeProject.routes.length === 0" class="route-empty">
              <RouteIcon :size="24" />
              <div>该项目还没有路由命令</div>
              <div class="route-empty-sub">点击「新增路由」逐条添加，或「批量导入」直接粘贴 route add 命令</div>
            </div>
          </div>
        </template>
        <div v-else class="route-empty route-empty-main">
          <RouteIcon :size="28" />
          <div>还没有路由项目</div>
          <div class="route-empty-sub">点击「新建」创建项目并初始化本项目的路由命令</div>
          <button class="route-btn primary route-empty-btn" @click="openCreateProject"><PlusIcon :size="12" /> 新建项目</button>
        </div>
      </section>
    </div>

    <div v-if="projectDialog.visible" class="route-modal-overlay">
      <div class="route-modal">
        <div class="route-modal-header">
          <span>{{ projectDialog.mode === 'create' ? '新建项目' : '重命名项目' }}</span>
          <button class="route-modal-close" @click="projectDialog.visible = false"><XIcon :size="14" /></button>
        </div>
        <div class="route-modal-body">
          <label class="route-form-label">项目名称</label>
          <input
            class="route-form-input"
            v-model="projectDialog.name"
            placeholder="例如：XX 项目组"
            @keydown.enter="confirmProjectDialog"
          />
          <template v-if="projectDialog.mode === 'create'">
            <label class="route-form-label">初始路由命令（可选，每行一条）</label>
            <textarea
              class="route-form-textarea"
              v-model="projectDialog.initialText"
              rows="5"
              placeholder="route add 10.0.0.0 mask 255.0.0.0 192.168.1.1"
            ></textarea>
            <div v-if="projectDialog.initialText.trim()" class="route-parse-preview">
              <span class="route-parse-ok">识别到 {{ projectParsePreview.routes.length }} 条有效路由</span>
              <span v-if="projectParsePreview.routes.length === 0" class="route-parse-warn">没有可导入的有效路由</span>
              <div v-for="(err, i) in projectParsePreview.errors" :key="i" class="route-parse-error">{{ err }}</div>
            </div>
          </template>
          <div v-if="projectDialog.error" class="route-form-error">{{ projectDialog.error }}</div>
        </div>
        <div class="route-modal-footer">
          <button class="route-btn" @click="projectDialog.visible = false">取消</button>
          <button class="route-btn primary" @click="confirmProjectDialog">{{ projectDialog.mode === 'create' ? '创建' : '保存' }}</button>
        </div>
      </div>
    </div>

    <div v-if="routeDialog.visible" class="route-modal-overlay">
      <div class="route-modal">
        <div class="route-modal-header">
          <span>{{ routeDialog.mode === 'add' ? '新增路由' : '编辑路由' }}</span>
          <button class="route-modal-close" @click="routeDialog.visible = false"><XIcon :size="14" /></button>
        </div>
        <div class="route-modal-body">
          <div class="route-form-row">
            <div class="route-form-col">
              <label class="route-form-label">目标网段</label>
              <input class="route-form-input" v-model="routeDialog.dest" placeholder="10.0.0.0" />
            </div>
            <div class="route-form-col">
              <label class="route-form-label">子网掩码</label>
              <input class="route-form-input" v-model="routeDialog.mask" placeholder="255.0.0.0" />
            </div>
          </div>
          <label class="route-form-label">网关</label>
          <input class="route-form-input" v-model="routeDialog.gateway" placeholder="192.168.1.1" @keydown.enter="confirmRouteDialog" />
          <label class="route-form-label">备注（可选）</label>
          <input class="route-form-input" v-model="routeDialog.note" placeholder="例如：内网办公网段" @keydown.enter="confirmRouteDialog" />
          <div class="route-command-preview">
            <span class="route-command-preview-label">将执行的命令</span>
            <code>{{ routeCommandPreview }}</code>
          </div>
          <div v-if="routeDialog.error" class="route-form-error">{{ routeDialog.error }}</div>
        </div>
        <div class="route-modal-footer">
          <button class="route-btn" @click="routeDialog.visible = false">取消</button>
          <button class="route-btn primary" @click="confirmRouteDialog">{{ routeDialog.mode === 'add' ? '添加' : '保存' }}</button>
        </div>
      </div>
    </div>

    <div v-if="importDialog.visible" class="route-modal-overlay">
      <div class="route-modal route-modal-wide">
        <div class="route-modal-header">
          <span>批量导入路由</span>
          <button class="route-modal-close" @click="importDialog.visible = false"><XIcon :size="14" /></button>
        </div>
        <div class="route-modal-body">
          <div class="route-import-hint">
            每行一条，直接粘贴 <code>route add 10.0.0.0 mask 255.0.0.0 192.168.1.1</code> 即可；
            <code>#</code> 后的内容作为备注；不使用 <code>-p</code>。
          </div>
          <textarea
            class="route-form-textarea route-import-textarea"
            v-model="importDialog.text"
            rows="7"
            placeholder="route add 10.0.0.0 mask 255.0.0.0 192.168.1.1&#10;route add 10.1.0.0 mask 255.0.0.0 192.168.1.1"
          ></textarea>
          <div v-if="importDialog.text.trim()" class="route-parse-preview">
            <span class="route-parse-ok">识别到 {{ importPreview.routes.length }} 条有效路由</span>
            <span v-if="importDuplicateCount > 0" class="route-parse-warn">其中 {{ importDuplicateCount }} 条与现有路由重复，将自动跳过</span>
            <span v-if="importPreview.routes.length === 0" class="route-parse-warn">没有可导入的有效路由</span>
            <div v-for="(err, i) in importPreview.errors" :key="i" class="route-parse-error">{{ err }}</div>
          </div>
          <div v-if="importDialog.error" class="route-form-error">{{ importDialog.error }}</div>
        </div>
        <div class="route-modal-footer">
          <button class="route-btn" @click="importDialog.visible = false">取消</button>
          <button class="route-btn primary" :disabled="importPreview.routes.length === 0" @click="confirmImport">导入</button>
        </div>
      </div>
    </div>

    <div v-if="routeTableDialog.visible" class="route-modal-overlay">
      <div class="route-modal route-modal-table">
        <div class="route-modal-header">
          <span>系统路由表（route print）</span>
          <button class="route-modal-close" @click="closeRouteTable"><XIcon :size="14" /></button>
        </div>
        <div class="route-modal-body route-table-body">
          <div v-if="routeTableDialog.message" class="route-table-error">{{ routeTableDialog.message }}</div>
          <div v-if="routeTableDialog.baseline" class="route-table-diff-summary">
            <span class="route-diff-added">+ 新增 {{ routeTableAddedCount }} 行</span>
            <span class="route-diff-removed">- 移除 {{ routeTableRemovedCount }} 行</span>
            <span v-if="routeTableAddedCount === 0 && routeTableRemovedCount === 0" class="route-diff-none">未检测到路由表变化</span>
          </div>
          <div v-if="routeTableDialog.lines.length" class="route-table-content">
            <div
              v-for="(entry, index) in routeTableDialog.lines"
              :key="index"
              class="route-table-line"
              :class="entry.type"
            >{{ entry.text || ' ' }}</div>
          </div>
          <div v-else-if="!routeTableDialog.message" class="route-table-empty">暂无数据</div>
        </div>
        <div class="route-modal-footer route-table-footer">
          <span class="route-table-time">{{ routeTableDialog.updatedAt ? '更新于 ' + formatRouteTime(routeTableDialog.updatedAt) : '' }}</span>
          <div class="route-table-footer-actions">
            <button class="route-btn" @click="copyRouteTable">{{ routeTableDialog.copied ? '已复制' : '复制内容' }}</button>
            <button class="route-btn" @click="refreshRouteTable">刷新</button>
            <button class="route-btn primary" @click="closeRouteTable">关闭</button>
          </div>
        </div>
      </div>
    </div>

    <NotificationArea panel-id="route" />
  </div>
</template>

<script setup>
import { computed, inject, onMounted, reactive, ref, watch } from 'vue'
import { Route, Plus, Play, Pencil, Trash2, X, CircleCheck, AlertTriangle, Undo2, ClipboardPaste, Table } from 'lucide-vue-next'
import { useNotification, copyTextToClipboard, pendingText } from '@/composables'
import { useRoutes, parseRouteLines, routeCommandText } from '@/composables/useRoutes'
import NotificationArea from './NotificationArea.vue'

const RouteIcon = Route
const PlusIcon = Plus
const PlayIcon = Play
const PencilIcon = Pencil
const Trash2Icon = Trash2
const XIcon = X
const CircleCheckIcon = CircleCheck
const AlertTriangleIcon = AlertTriangle
const Undo2Icon = Undo2
const ClipboardPasteIcon = ClipboardPaste
const TableIcon = Table

const confirm = inject('confirm')
const { showNotification } = useNotification()
const {
  routeState,
  loadRoutes,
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
  formatRouteTime
} = useRoutes()

const activeProject = computed(() => {
  return routeState.projects.find(p => p.id === routeState.activeProjectId) || null
})

const projectDialog = reactive({
  visible: false,
  mode: 'create',
  editingId: null,
  name: '',
  initialText: '',
  error: ''
})

const routeDialog = reactive({
  visible: false,
  mode: 'add',
  editingId: null,
  dest: '',
  mask: '',
  gateway: '',
  note: '',
  error: ''
})

const importDialog = reactive({
  visible: false,
  text: '',
  error: ''
})

const routeTableDialog = reactive({
  visible: false,
  content: '',
  baseline: '',
  lines: [],
  message: '',
  updatedAt: 0,
  copied: false
})

const routeTableAddedCount = computed(() => routeTableDialog.lines.filter(line => line.type === 'added').length)
const routeTableRemovedCount = computed(() => routeTableDialog.lines.filter(line => line.type === 'removed').length)

const projectParsePreview = computed(() => parseRouteLines(projectDialog.initialText))
const importPreview = computed(() => parseRouteLines(importDialog.text))

const routeCommandPreview = computed(() => {
  return `route add ${routeDialog.dest || '<目标网段>'} mask ${routeDialog.mask || '<子网掩码>'} ${routeDialog.gateway || '<网关>'}`
})

const importDuplicateCount = computed(() => {
  if (!activeProject.value) return 0
  const existing = new Set(activeProject.value.routes.map(r => `${r.dest}|${r.mask}|${r.gateway}`))
  return importPreview.value.routes.filter(r => existing.has(`${r.dest}|${r.mask}|${r.gateway}`)).length
})

function statusOf(routeId) {
  return getRouteStatus(routeId)
}

function selectProject(projectId) {
  setActiveProject(projectId)
}

function openCreateProject() {
  projectDialog.visible = true
  projectDialog.mode = 'create'
  projectDialog.editingId = null
  projectDialog.name = ''
  projectDialog.initialText = ''
  projectDialog.error = ''
}

function openRenameProject(project) {
  projectDialog.visible = true
  projectDialog.mode = 'rename'
  projectDialog.editingId = project.id
  projectDialog.name = project.name
  projectDialog.initialText = ''
  projectDialog.error = ''
}

function confirmProjectDialog() {
  projectDialog.error = ''
  if (projectDialog.mode === 'create') {
    if (projectDialog.initialText.trim() && projectParsePreview.value.errors.length > 0) {
      projectDialog.error = '初始路由命令存在格式错误，请修正后再创建'
      return
    }
    const result = createProject(projectDialog.name, projectDialog.initialText)
    if (!result.ok) {
      projectDialog.error = result.error
      return
    }
    projectDialog.visible = false
    const imported = result.importResult
    if (imported && imported.added > 0) {
      const extra = imported.skipped > 0 ? `，跳过重复 ${imported.skipped} 条` : ''
      showNotification('route', `项目「${result.project.name}」创建成功，已导入 ${imported.added} 条路由${extra}`, 'success')
    } else {
      showNotification('route', `项目「${result.project.name}」创建成功`, 'success')
    }
  } else {
    const result = renameProject(projectDialog.editingId, projectDialog.name)
    if (!result.ok) {
      projectDialog.error = result.error
      return
    }
    projectDialog.visible = false
    showNotification('route', '项目已重命名', 'success')
  }
}

function confirmDeleteProject(project) {
  confirm.title = '删除项目'
  confirm.message = `确定要删除项目「${project.name}」吗？其下 ${project.routes.length} 条路由配置将一并删除（不影响系统路由表）。`
  confirm.onConfirm = () => {
    deleteProject(project.id)
    confirm.visible = false
    showNotification('route', `项目「${project.name}」已删除`, 'success')
  }
  confirm.visible = true
}

function openAddRoute() {
  if (!activeProject.value) return
  routeDialog.visible = true
  routeDialog.mode = 'add'
  routeDialog.editingId = null
  routeDialog.dest = ''
  routeDialog.mask = ''
  routeDialog.gateway = ''
  routeDialog.note = ''
  routeDialog.error = ''
}

function openEditRoute(route) {
  routeDialog.visible = true
  routeDialog.mode = 'edit'
  routeDialog.editingId = route.id
  routeDialog.dest = route.dest
  routeDialog.mask = route.mask
  routeDialog.gateway = route.gateway
  routeDialog.note = route.note || ''
  routeDialog.error = ''
}

function confirmRouteDialog() {
  if (!activeProject.value) return
  routeDialog.error = ''
  const payload = {
    dest: routeDialog.dest,
    mask: routeDialog.mask,
    gateway: routeDialog.gateway,
    note: routeDialog.note
  }
  const result = routeDialog.mode === 'add'
    ? addRoute(activeProject.value.id, payload)
    : updateRoute(activeProject.value.id, routeDialog.editingId, payload)
  if (!result.ok) {
    routeDialog.error = result.error
    return
  }
  routeDialog.visible = false
  showNotification('route', routeDialog.mode === 'add' ? '路由已添加' : '路由已保存', 'success')
}

function confirmDeleteRoute(route) {
  if (!activeProject.value) return
  const projectId = activeProject.value.id
  confirm.title = '删除路由配置'
  confirm.message = `确定要删除路由「${routeCommandText(route)}」吗？仅删除本地配置，不影响系统路由表。`
  confirm.onConfirm = () => {
    deleteRoute(projectId, route.id)
    confirm.visible = false
    showNotification('route', '路由配置已删除', 'success')
  }
  confirm.visible = true
}

function buildLineDiff(beforeText, afterText) {
  const before = String(beforeText || '').split(/\r?\n/)
  const after = String(afterText || '').split(/\r?\n/)
  const n = before.length
  const m = after.length
  const dp = Array.from({ length: n + 1 }, () => new Uint16Array(m + 1))
  for (let i = n - 1; i >= 0; i--) {
    for (let j = m - 1; j >= 0; j--) {
      if (before[i] === after[j]) {
        dp[i][j] = dp[i + 1][j + 1] + 1
      } else {
        dp[i][j] = Math.max(dp[i + 1][j], dp[i][j + 1])
      }
    }
  }
  const entries = []
  let i = 0
  let j = 0
  while (i < n && j < m) {
    if (before[i] === after[j]) {
      entries.push({ type: 'same', text: after[j] })
      i++
      j++
    } else if (dp[i + 1][j] >= dp[i][j + 1]) {
      entries.push({ type: 'removed', text: before[i] })
      i++
    } else {
      entries.push({ type: 'added', text: after[j] })
      j++
    }
  }
  while (i < n) {
    entries.push({ type: 'removed', text: before[i] })
    i++
  }
  while (j < m) {
    entries.push({ type: 'added', text: after[j] })
    j++
  }
  return entries
}

function readRouteTableRaw() {
  const result = fetchRouteTable()
  return result && result.success ? (result.output || '') : ''
}

function setRouteTableData(result, beforeText) {
  if (result && result.success) {
    const afterRaw = result.output || ''
    routeTableDialog.content = afterRaw || '（route print 无输出）'
    routeTableDialog.message = ''
    const baseline = beforeText || ''
    routeTableDialog.baseline = baseline
    if (baseline) {
      routeTableDialog.lines = buildLineDiff(baseline, afterRaw)
    } else {
      routeTableDialog.lines = String(afterRaw || '').split(/\r?\n/).map(text => ({ type: 'same', text }))
    }
  } else {
    routeTableDialog.content = (result && result.output) || ''
    routeTableDialog.message = (result && result.message) || '读取路由表失败'
    routeTableDialog.baseline = ''
    routeTableDialog.lines = []
  }
  routeTableDialog.updatedAt = Date.now()
  routeTableDialog.copied = false
}

function refreshRouteTable() {
  const result = fetchRouteTable()
  setRouteTableData(result, routeTableDialog.baseline)
}

function openRouteTable() {
  routeTableDialog.visible = true
  const result = fetchRouteTable()
  setRouteTableData(result, '')
}

function openRouteTableAfterOperation(beforeText) {
  routeTableDialog.visible = true
  const result = fetchRouteTable()
  setRouteTableData(result, beforeText)
}

function closeRouteTable() {
  routeTableDialog.visible = false
}

function copyRouteTable() {
  if (!routeTableDialog.content) return
  copyTextToClipboard(routeTableDialog.content).then(() => {
    routeTableDialog.copied = true
    setTimeout(() => { routeTableDialog.copied = false }, 1500)
  }).catch(() => {
    showNotification('route', '复制失败', 'error')
  })
}

function handleExecuteRoute(route) {
  const beforeText = readRouteTableRaw()
  const result = executeRoute(route)
  showNotification('route', `${route.dest}：${result.message}`, result.success ? 'success' : 'error')
  openRouteTableAfterOperation(beforeText)
}

function handleRevokeRoute(route) {
  const beforeText = readRouteTableRaw()
  const result = revokeRoute(route)
  showNotification('route', `${route.dest}：${result.message}`, result.success ? 'success' : 'error')
  openRouteTableAfterOperation(beforeText)
}

function handleExecuteAll() {
  if (!activeProject.value) return
  const beforeText = readRouteTableRaw()
  executeProjectRoutes(activeProject.value.id)
  openRouteTableAfterOperation(beforeText)
}

function handleRevokeAll() {
  if (!activeProject.value) return
  const project = activeProject.value
  confirm.title = '撤销全部路由'
  confirm.message = `确定要撤销项目「${project.name}」下的全部 ${project.routes.length} 条路由吗？将对每条路由执行 route delete。`
  confirm.onConfirm = () => {
    confirm.visible = false
    const beforeText = readRouteTableRaw()
    revokeProjectRoutes(project.id)
    openRouteTableAfterOperation(beforeText)
  }
  confirm.visible = true
}

function openImport() {
  if (!activeProject.value) return
  importDialog.visible = true
  importDialog.text = ''
  importDialog.error = ''
}

function applyPendingText() {
  const pending = pendingText.value
  if (!pending || pending.code !== 'route-manager' || typeof pending.text !== 'string') return
  const text = pending.text
  pendingText.value = null
  loadRoutes()
  if (activeProject.value) {
    importDialog.visible = true
    importDialog.text = text
    importDialog.error = ''
  } else {
    projectDialog.visible = true
    projectDialog.mode = 'create'
    projectDialog.editingId = null
    projectDialog.name = ''
    projectDialog.initialText = text
    projectDialog.error = ''
    showNotification('route', '未找到项目，已预填路由命令，请先创建项目', 'info')
  }
}
watch(pendingText, applyPendingText, { immediate: true, flush: 'post' })

function confirmImport() {
  if (!activeProject.value) return
  importDialog.error = ''
  const projectId = activeProject.value.id
  const result = importRoutes(projectId, importDialog.text)
  if (result.added === 0) {
    importDialog.error = result.errors.length > 0
      ? '没有导入任何路由，请检查输入内容'
      : (result.skipped > 0 ? '所有路由均与现有路由重复' : '请粘贴路由命令')
    return
  }
  importDialog.visible = false
  const parts = [`已导入 ${result.added} 条路由`]
  if (result.skipped > 0) parts.push(`跳过重复 ${result.skipped} 条`)
  if (result.errors.length > 0) parts.push(`忽略格式错误 ${result.errors.length} 行`)
  showNotification('route', parts.join('，'), result.errors.length > 0 ? 'warning' : 'success')
}

const syncHint = ref('项目与路由保存在 uTools 同步数据库，登录同一 uTools 账号并开启数据同步后，可在不同电脑自动同步使用')
const syncHintWarning = ref(false)

onMounted(() => {
  loadRoutes()
  try {
    const utools = window.utools
    if (utools && utools.db && typeof utools.db.replicateStateFromCloud === 'function') {
      const state = utools.db.replicateStateFromCloud()
      if (state === null) {
        syncHintWarning.value = true
        syncHint.value = '当前未开启 uTools 数据同步，项目仅保存在本机；登录同一账号并开启数据同步后可在不同电脑使用'
      }
    }
  } catch (e) {}
})
</script>
