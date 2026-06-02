import { ref, reactive } from 'vue'
import { useNotification } from './useNotification'
import { useToolUsage } from './useToolUsage'

const { showNotification } = useNotification()
const { recordUsage } = useToolUsage()

const HOSTS_MAX_HISTORY = 8
const HOSTS_APPEND_TEMPLATE = '# 新添加的 hosts 记录\n127.0.0.1  example.com'

export function useHosts() {

  const hostsFilePath = ref('')
  const hostsFileWritable = ref(false)
  const hostsContent = ref('')
  const hostsHistory = reactive([])
  const hostsInitialSnapshot = ref(null)
  const hostsPermission = reactive({ exists: false, readable: false, writable: false, error: '', loaded: false })
  const hostsAppendVisible = ref(false)
  const hostsAppendContent = ref('')
  const hostsHistoryExpanded = ref(true)
  const hostsDiffModal = reactive({ visible: false, title: '', content: '', viewingIndex: -1 })

  function formatTime(ts) {
    const d = new Date(ts)
    const pad = (n) => String(n).padStart(2, '0')
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) + ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes()) + ':' + pad(d.getSeconds())
  }

  function _detectHostsPath() {
    try {
      if (typeof window.utoolsApi !== 'undefined') {
        if (window.utoolsApi.getHostsPath) {
          const p = window.utoolsApi.getHostsPath()
          if (p) return p
        }
        if (window.utoolsApi.getPlatform) {
          const info = window.utoolsApi.getPlatform()
          if (info && info.platform === 'win32') {
            return 'C:\\Windows\\System32\\drivers\\etc\\hosts'
          } else if (info && (info.platform === 'darwin' || info.platform === 'linux')) {
            return '/etc/hosts'
          }
        }
      }
    } catch (e) {}
    const pf = (navigator.platform || navigator.userAgent || '').toLowerCase()
    if (pf.indexOf('win') !== -1) {
      return 'C:\\Windows\\System32\\drivers\\etc\\hosts'
    }
    return '/etc/hosts'
  }

  function initHostsPath() {
    hostsFilePath.value = _detectHostsPath()
    return !!hostsFilePath.value
  }

  function loadHostsFile() {
    const pathOk = initHostsPath()
    if (!pathOk) {
      hostsPermission.loaded = true
      hostsPermission.error = '无法检测 hosts 文件路径'
      showNotification('hosts', '无法检测 hosts 文件路径', 'error')
      return
    }

    if (typeof window.utoolsApi === 'undefined') {
      hostsPermission.loaded = true
      hostsPermission.error = 'utoolsApi 不可用'
      showNotification('hosts', 'utoolsApi 不可用，请在 utools 环境中运行本工具', 'error')
      return
    }

    let perm
    try { perm = window.utoolsApi.checkFilePermission(hostsFilePath.value) }
    catch (e) {
      hostsPermission.loaded = true
      hostsPermission.error = '权限检查失败：' + e.message
      showNotification('hosts', '权限检查失败：' + e.message, 'error')
      return
    }

    Object.assign(hostsPermission, perm, { loaded: true })

    if (!perm.exists) {
      showNotification('hosts', 'hosts 文件不存在：' + hostsFilePath.value, 'error')
      return
    }
    if (!perm.readable) {
      showNotification('hosts', '没有读取权限，请以管理员身份运行本工具', 'error')
      return
    }

    let content
    try { content = window.utoolsApi.readFile(hostsFilePath.value) }
    catch (e) {
      showNotification('hosts', '读取 hosts 文件失败：' + e.message, 'error')
      return
    }

    if (content === null || content === undefined) {
      showNotification('hosts', '读取 hosts 文件失败', 'error')
      return
    }

    hostsInitialSnapshot.value = { content, time: Date.now() }
    hostsHistory.splice(0, hostsHistory.length)
    hostsContent.value = content
    hostsFileWritable.value = perm.writable

    if (perm.writable) {
      showNotification('hosts', 'hosts 文件加载成功，已保存初始快照，拥有读写权限', 'success')
    } else {
      showNotification('hosts', 'hosts 文件加载成功（只读），已保存初始快照', 'warning')
    }
  }

  function saveHostsFile() {
    if (!hostsFilePath.value || !hostsFileWritable.value) {
      showNotification('hosts', '没有写入权限，无法保存。请以管理员身份运行本工具。', 'error')
      return
    }
    let success = false
    try { success = window.utoolsApi.writeFile(hostsFilePath.value, hostsContent.value) }
    catch (e) {
      showNotification('hosts', '保存失败：' + e.message, 'error')
      return
    }
    if (success) {
      recordUsage('hosts')
      hostsHistory.push({ content: hostsContent.value, time: Date.now() })
      if (hostsHistory.length > HOSTS_MAX_HISTORY) {
        hostsHistory.splice(0, hostsHistory.length - HOSTS_MAX_HISTORY)
      }
      showNotification('hosts', 'hosts 文件保存成功（已记录第' + hostsHistory.length + '次修改）', 'success')
    } else {
      showNotification('hosts', 'hosts 文件保存失败，请检查权限', 'error')
    }
  }

  function refreshHostsFile() {
    loadHostsFile()
  }

  function copyHostsContent() {
    if (hostsContent.value) {
      navigator.clipboard.writeText(hostsContent.value).then(() => {
        showNotification('hosts', '内容已复制到剪贴板', 'success')
      }).catch(() => {
        showNotification('hosts', '复制失败', 'error')
      })
    } else {
      showNotification('hosts', '没有内容可复制', 'warning')
    }
  }

  function showHostsAppend() {
    hostsAppendVisible.value = true
    hostsAppendContent.value = '# 备注说明'
    navigator.clipboard.readText().then((text) => {
      if (text && text.trim()) {
        hostsAppendContent.value = text
        showNotification('hosts', '已自动识别并粘贴剪贴板内容', 'success')
      }
    }).catch(() => {})
  }

  function hideHostsAppend() {
    hostsAppendVisible.value = false
  }

  function pasteFromClipboard() {
    navigator.clipboard.readText().then((text) => {
      if (text) {
        hostsAppendContent.value = text
        showNotification('hosts', '已粘贴剪贴板内容', 'success')
      } else {
        showNotification('hosts', '剪贴板为空', 'warning')
      }
    }).catch(() => {
      showNotification('hosts', '无法读取剪贴板，请手动粘贴（Ctrl+V）', 'warning')
    })
  }

  function appendHostsContent() {
    if (!hostsAppendContent.value.trim()) {
      showNotification('hosts', '追加内容不能为空', 'warning')
      return
    }
    let current = hostsContent.value
    if (current && !current.endsWith('\n')) current += '\n'
    hostsContent.value = current + hostsAppendContent.value
    hideHostsAppend()
    showNotification('hosts', '内容已追加到编辑器，请点击「保存」写入文件', 'success')
  }

  function appendAndSaveHosts() {
    if (!hostsAppendContent.value.trim()) {
      showNotification('hosts', '追加内容不能为空', 'warning')
      return
    }
    let current = hostsContent.value
    if (current && !current.endsWith('\n')) current += '\n'
    hostsContent.value = current + hostsAppendContent.value
    hideHostsAppend()
    saveHostsFile()
  }

  function viewHostsHistory(index) {
    let content = '', title = ''
    if (index === 'initial') {
      content = hostsInitialSnapshot.value.content
      title = '初始版本 - ' + formatTime(hostsInitialSnapshot.value.time)
    } else {
      content = hostsHistory[index].content
      title = '第' + (index + 1) + '次修改 - ' + formatTime(hostsHistory[index].time)
    }
    hostsDiffModal.title = title
    hostsDiffModal.content = content
    hostsDiffModal.viewingIndex = index
    hostsDiffModal.visible = true
  }

  function closeHostsDiffModal() {
    hostsDiffModal.visible = false
    hostsDiffModal.viewingIndex = -1
  }

  function restoreHostsHistory(index) {
    let content = ''
    if (index === 'initial') {
      content = hostsInitialSnapshot.value.content
    } else {
      content = hostsHistory[index].content
    }
    hostsContent.value = content
    showNotification('hosts', '已恢复到' + (index === 'initial' ? '初始' : '第' + (index + 1) + '次修改') + '版本，请点击「保存」写入文件', 'success')
  }

  function restoreAndSaveHostsHistory(index) {
    restoreHostsHistory(index)
    if (hostsFileWritable.value) {
      saveHostsFile()
    } else {
      showNotification('hosts', '没有写入权限，无法保存。请以管理员身份运行本工具。', 'error')
    }
  }

  return {
    hostsFilePath,
    hostsFileWritable,
    hostsContent,
    hostsHistory,
    hostsInitialSnapshot,
    hostsPermission,
    hostsAppendVisible,
    hostsAppendContent,
    hostsHistoryExpanded,
    hostsDiffModal,
    formatTime,
    loadHostsFile,
    saveHostsFile,
    refreshHostsFile,
    copyHostsContent,
    showHostsAppend,
    hideHostsAppend,
    pasteFromClipboard,
    appendHostsContent,
    appendAndSaveHosts,
    viewHostsHistory,
    closeHostsDiffModal,
    restoreHostsHistory,
    restoreAndSaveHostsHistory
  }
}
