<template>
  <div class="tool-panel active" data-panel="hosts">
    <div class="hosts-path-bar">
      <span class="hosts-path-label">Hosts 文件路径：</span>
      <span class="hosts-path-value">{{ hostsFilePath || '-' }}</span>
      <button class="primary" @click="loadHostsFile" style="padding:4px 10px;font-size:12px;white-space:nowrap;">打开文件</button>
    </div>
    <div v-if="hostsPermission.loaded" class="hosts-permission-bar" :class="permClass">
      <CircleCheckIcon v-if="hostsPermission.readable" :size="14" /> <span>可读</span>
      <CircleCheckIcon v-if="hostsPermission.writable" :size="14" /> <span>可写</span>
      <AlertTriangleIcon v-if="!hostsPermission.writable && hostsPermission.readable" :size="14" /> <span v-if="!hostsPermission.writable">不可写</span>
    </div>
    <div class="hosts-editor-area">
      <textarea v-model="hostsContent" class="hosts-editor-textarea" :disabled="!hostsPermission.readable" placeholder="点击「打开文件」按钮加载 hosts 文件内容"></textarea>
    </div>
    <div class="button-bar">
      <button class="primary" :disabled="!hostsFileWritable" @click="saveHostsFile">保存</button>
      <button :disabled="!hostsFileWritable" @click="showHostsAppend">追加</button>
      <button @click="refreshHostsFile">刷新</button>
      <button @click="copyHostsContent">复制</button>
    </div>
    <div v-if="hostsAppendVisible" class="hosts-append-section visible">
      <div class="hosts-append-header">
        <span class="hosts-append-title"><PlusCircleIcon :size="14" /> 追加内容</span>
        <button class="hosts-append-close" @click="hideHostsAppend">&times;</button>
      </div>
      <div class="hosts-append-body">
        <textarea v-model="hostsAppendContent" class="hosts-append-textarea" placeholder="输入要追加到 hosts 文件末尾的内容"></textarea>
        <div class="hosts-append-actions">
          <button class="primary" @click="appendHostsContent">追加</button>
          <button class="success" @click="appendAndSaveHosts">追加并保存</button>
          <button @click="pasteFromClipboard">粘贴剪贴板</button>
        </div>
      </div>
    </div>
    <div class="hosts-history-section">
      <div class="hosts-history-header" @click="hostsHistoryExpanded = !hostsHistoryExpanded">
        <span class="hosts-history-title"><HistoryIcon :size="14" /> 修改历史记录</span>
        <span class="hosts-history-toggle" :class="{ expanded: hostsHistoryExpanded }">▶</span>
      </div>
      <div v-if="hostsHistoryExpanded" class="hosts-history-body expanded">
        <div v-if="!hostsInitialSnapshot && hostsHistory.length === 0" class="hosts-history-empty">暂无历史记录</div>
        <template v-else>
          <div v-if="hostsInitialSnapshot" class="hosts-history-item initial">
            <span class="hosts-history-meta"><span class="hosts-history-badge initial">初始</span><span class="hosts-history-time">{{ formatTime(hostsInitialSnapshot.time) }}</span></span>
            <span class="hosts-history-actions">
              <button class="hosts-history-btn" @click="viewHostsHistory('initial')">查看</button>
              <button class="hosts-history-btn restore" @click="restoreHostsHistory('initial')">恢复</button>
            </span>
          </div>
          <div v-for="(item, i) in hostsHistory" :key="i" class="hosts-history-item">
            <span class="hosts-history-meta"><span class="hosts-history-badge save">第{{ i + 1 }}次</span><span class="hosts-history-time">{{ formatTime(item.time) }}</span></span>
            <span class="hosts-history-actions">
              <button class="hosts-history-btn" @click="viewHostsHistory(i)">查看</button>
              <button class="hosts-history-btn restore" @click="restoreHostsHistory(i)">恢复</button>
            </span>
          </div>
        </template>
      </div>
    </div>
    <div v-if="hostsDiffModal.visible" class="hosts-diff-modal">
      <div class="hosts-diff-dialog">
        <div class="hosts-diff-dialog-header"><span class="hosts-diff-dialog-title">{{ hostsDiffModal.title }}</span><button class="hosts-diff-dialog-close" @click="closeHostsDiffModal">&times;</button></div>
        <div class="hosts-diff-dialog-body"><pre class="hosts-diff-content">{{ hostsDiffModal.content }}</pre></div>
        <div class="hosts-diff-dialog-footer">
          <button @click="closeHostsDiffModal">关闭</button>
          <button v-if="hostsFileWritable" class="primary" @click="restoreHostsHistory(hostsDiffModal.viewingIndex); closeHostsDiffModal()">恢复此版本</button>
        </div>
      </div>
    </div>
    <NotificationArea panel-id="hosts" />
  </div>
</template>

<script setup>
import { computed, onMounted } from 'vue'
import { CircleCheck, AlertTriangle, PlusCircle, History } from 'lucide-vue-next'
import { useHosts } from '@/composables'
import NotificationArea from './NotificationArea.vue'

const CircleCheckIcon = CircleCheck
const AlertTriangleIcon = AlertTriangle
const PlusCircleIcon = PlusCircle
const HistoryIcon = History

const {
  hostsFilePath, hostsFileWritable, hostsContent, hostsHistory, hostsInitialSnapshot,
  hostsPermission, hostsAppendVisible, hostsAppendContent, hostsHistoryExpanded,
  hostsDiffModal, formatTime, loadHostsFile, saveHostsFile, refreshHostsFile,
  copyHostsContent, showHostsAppend, hideHostsAppend, pasteFromClipboard,
  appendHostsContent, appendAndSaveHosts, viewHostsHistory, closeHostsDiffModal,
  restoreHostsHistory
} = useHosts()

const permClass = computed(() => {
  if (!hostsPermission.readable) return 'no-permission'
  if (!hostsPermission.writable) return 'no-write'
  return 'has-permission'
})

onMounted(() => {
  loadHostsFile()
})
</script>
