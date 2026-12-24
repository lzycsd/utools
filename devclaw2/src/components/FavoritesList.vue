<template>
  <div>
    <div v-for="folder in sortedFolders" :key="folder.id" class="fav-folder" :data-folder-id="folder.id">
      <div class="fav-folder-header"
        :class="{ 'drag-over-folder': dragState.overFolderId === folder.id }"
        @click="toggleFolder(folder.id)"
        @contextmenu.prevent="showFolderMenu($event, folder.id)"
        @dragover.prevent="onDragOverFolder($event, folder.id)"
        @dragleave="onDragLeaveFolder($event, folder.id)"
        @drop="onDropOnFolder($event, folder.id)">
        <span class="fav-folder-toggle" :class="{ expanded: expandedFolders.has(folder.id) }"><ChevronRightIcon :size="10" /></span>
        <span class="fav-folder-icon"><FolderOpenIcon :size="14" /></span>
        <span class="fav-folder-name">{{ folder.name }}</span>
        <span v-if="folder.items.length" style="font-size:11px;color:#999;margin-left:4px;">({{ folder.items.length }})</span>
        <div class="fav-folder-actions">
          <button class="fav-folder-more-btn" @click.stop="showFolderMenu($event, folder.id)"><MoreVerticalIcon :size="12" /></button>
        </div>
      </div>
      <div v-if="expandedFolders.has(folder.id)" class="fav-folder-children expanded">
        <div v-if="folder.items.length === 0" class="fav-empty" style="padding:10px;">文件夹为空</div>
        <div v-for="(itemId, idx) in folder.items" :key="itemId" class="fav-item"
          :class="{ dragging: dragState.draggingId === itemId, 'drag-over': dragState.overId === itemId }"
          draggable="true"
          @dragstart="onDragStart($event, itemId, folder.id, idx)"
          @dragover.prevent="onDragOver($event, itemId, folder.id, idx)"
          @dragend="onDragEnd"
          @drop="onDrop($event, folder.id, idx)"
          @contextmenu.prevent="showItemMenu($event, itemId, folder.id)"
          @click="$emit('select', itemId)">
          <span class="fav-item-icon"><component :is="getIcon(itemId)" :size="12" /></span>
          <span class="fav-item-name">{{ getName(itemId) }}</span>
          <button class="fav-item-more-btn" @click.stop="showItemMenu($event, itemId, folder.id)"><MoreVerticalIcon :size="12" /></button>
          <span class="fav-item-drag"><GripVerticalIcon :size="10" /></span>
        </div>
      </div>
    </div>
    <div v-if="favoritesData.ungrouped.length" class="fav-folder" data-folder-id="ungrouped">
      <div class="fav-folder-header"
        :class="{ 'drag-over-folder': dragState.overFolderId === 'ungrouped' }"
        @click="toggleFolder('ungrouped')"
        @dragover.prevent="onDragOverFolder($event, 'ungrouped')"
        @dragleave="onDragLeaveFolder($event, 'ungrouped')"
        @drop="onDropOnFolder($event, 'ungrouped')">
        <span class="fav-folder-toggle" :class="{ expanded: expandedFolders.has('ungrouped') }"><ChevronRightIcon :size="10" /></span>
        <span class="fav-folder-icon"><BookmarkIcon :size="14" /></span>
        <span class="fav-folder-name">未分组</span>
      </div>
      <div v-if="expandedFolders.has('ungrouped')" class="fav-folder-children expanded">
        <div v-for="(itemId, idx) in favoritesData.ungrouped" :key="itemId" class="fav-item"
          :class="{ dragging: dragState.draggingId === itemId, 'drag-over': dragState.overId === itemId }"
          draggable="true"
          @dragstart="onDragStart($event, itemId, 'ungrouped', idx)"
          @dragover.prevent="onDragOver($event, itemId, 'ungrouped', idx)"
          @dragend="onDragEnd"
          @drop="onDrop($event, 'ungrouped', idx)"
          @contextmenu.prevent="showItemMenu($event, itemId, 'ungrouped')"
          @click="$emit('select', itemId)">
          <span class="fav-item-icon"><component :is="getIcon(itemId)" :size="12" /></span>
          <span class="fav-item-name">{{ getName(itemId) }}</span>
          <button class="fav-item-more-btn" @click.stop="showItemMenu($event, itemId, 'ungrouped')"><MoreVerticalIcon :size="12" /></button>
          <span class="fav-item-drag"><GripVerticalIcon :size="10" /></span>
        </div>
      </div>
    </div>
    <div v-if="totalFavCount === 0 && favoritesData.folders.length <= 1" class="fav-empty">
      <StarIcon :size="28" />
      <div>暂无收藏功能</div>
      <div style="margin-top:4px;font-size:11px;color:#bbb;">在目录中点击⭐收藏功能</div>
    </div>
    <div v-if="folderMenu.visible" class="fav-folder-menu show" :style="{ top: folderMenu.y + 'px', left: folderMenu.x + 'px' }">
      <div class="fav-folder-menu-item" @click="handleRenameFolder"><PencilIcon :size="12" /> 重命名</div>
      <div v-if="folderMenu.folderId !== 'default'" class="fav-folder-menu-item" @click="handleFolderMoveUp"><ArrowUpIcon :size="12" /> 上移</div>
      <div v-if="folderMenu.folderId !== 'default'" class="fav-folder-menu-item" @click="handleFolderMoveDown"><ArrowDownIcon :size="12" /> 下移</div>
      <div v-if="folderMenu.folderId !== 'default'" class="fav-folder-menu-item danger" @click="handleDeleteFolder"><Trash2Icon :size="12" /> 删除</div>
    </div>
    <div v-if="itemMenu.visible" class="fav-folder-menu show" :style="{ top: itemMenu.y + 'px', left: itemMenu.x + 'px' }">
      <div class="fav-folder-menu-item" @click="handleItemEdit"><PencilIcon :size="12" /> 编辑</div>
      <div class="fav-folder-menu-item" @click="handleItemMoveUp"><ArrowUpIcon :size="12" /> 上移</div>
      <div class="fav-folder-menu-item" @click="handleItemMoveDown"><ArrowDownIcon :size="12" /> 下移</div>
      <div class="fav-folder-menu-item danger" @click="handleItemDelete"><Trash2Icon :size="12" /> 删除</div>
    </div>
  </div>
  <div v-if="editDialog.visible" class="dialog-overlay">
    <div class="dialog-box" style="width:360px;">
      <div class="dialog-title">编辑收藏项</div>
      <div class="edit-dialog-field">
        <div class="edit-dialog-label">功能名称：</div>
        <input type="text" class="folder-alias-input folder-readonly-input" :value="editDialog.originalName" readonly />
      </div>
      <div class="edit-dialog-field">
        <div class="edit-dialog-label">备注名称：</div>
        <input type="text" class="folder-alias-input" v-model="editDialog.customName" :placeholder="editDialog.originalName" ref="editInput" @keydown.enter="confirmEdit" />
      </div>
      <div class="dialog-actions">
        <button class="dialog-btn" @click="editDialog.visible = false">取消</button>
        <button class="dialog-btn dialog-btn-primary" @click="confirmEdit">确定</button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, inject, reactive, watch, onMounted, onBeforeUnmount, nextTick } from 'vue'
import { ChevronRight, FolderOpen, MoreVertical, GripVertical, Bookmark, Star, Pencil, ArrowUp, ArrowDown, Trash2, Folder, FileText, ClipboardList, Wrench, Type, FileCode2, Lock, Palette, Database, Terminal, Diamond, Hash, Coffee, KeyRound, Clock, Globe, Braces, Route, CodeXml, ScrollText, Gem, FileTerminal, FileBraces, Cpu, CaseSensitive, Scissors } from 'lucide-vue-next'
import { getLeafItemInfo } from '@/utils'

const ChevronRightIcon = ChevronRight
const FolderOpenIcon = FolderOpen
const MoreVerticalIcon = MoreVertical
const GripVerticalIcon = GripVertical
const BookmarkIcon = Bookmark
const StarIcon = Star
const PencilIcon = Pencil
const ArrowUpIcon = ArrowUp
const ArrowDownIcon = ArrowDown
const Trash2Icon = Trash2

const iconMap = {
  'clipboard-list': ClipboardList, 'wrench': Wrench, 'type': Type,
  'file-code-2': FileCode2, 'lock': Lock, 'palette': Palette,
  'file-code': FileCode2, 'database': Database, 'terminal': Terminal,
  'diamond': Diamond, 'hash': Hash, 'coffee': Coffee,
  'key-round': KeyRound, 'clock': Clock, 'globe': Globe, 'route': Route,
  'braces': Braces, 'folder': Folder, 'file-text': FileText,
  'folder-open': Folder, 'code-xml': CodeXml, 'scroll-text': ScrollText,
  'gem': Gem, 'file-terminal': FileTerminal, 'file-braces': FileBraces,
  'cpu': Cpu, 'case-sensitive': CaseSensitive, 'scissors': Scissors
}

const props = defineProps({ favoritedIds: Set })
const emit = defineEmits(['select', 'toggle-fav'])

const { favoritesData, renameFavoriteFolder, deleteFavoriteFolder, moveFavoriteFolderUp, moveFavoriteFolderDown, moveFavoriteItem, renameFavoriteItem, moveFavoriteItemUp, moveFavoriteItemDown, removeFavorite } = inject('favorites')
const confirm = inject('confirm')
const settings = inject('settings')

const expandedFolders = ref(new Set())

function syncExpandedFolders() {
  if (settings?.favoritesCollapseMode === 'expanded') {
    const ids = favoritesData.folders.map(f => f.id)
    ids.push('ungrouped')
    expandedFolders.value = new Set(ids)
  } else {
    expandedFolders.value = new Set()
  }
}

watch(() => favoritesData.folders.length, syncExpandedFolders, { immediate: true })
const folderMenu = reactive({ visible: false, x: 0, y: 0, folderId: null })
const itemMenu = reactive({ visible: false, x: 0, y: 0, itemId: null, folderId: null })
const editDialog = reactive({ visible: false, itemId: null, originalName: '', customName: '' })
const editInput = ref(null)
const dragState = reactive({ draggingId: null, srcFolderId: null, srcIndex: -1, overId: null, overFolderId: null })

const sortedFolders = computed(() => {
  return [...favoritesData.folders].sort((a, b) => {
    if (a.id === 'default') return 1
    if (b.id === 'default') return -1
    return 0
  })
})

const totalFavCount = computed(() => {
  let count = favoritesData.ungrouped.length
  favoritesData.folders.forEach(f => count += f.items.length)
  return count
})

function toggleFolder(id) { expandedFolders.value.has(id) ? expandedFolders.value.delete(id) : expandedFolders.value.add(id) }
function getIcon(itemId) { const info = getLeafItemInfo(itemId); return iconMap[info?.icon] || FileText }
function getName(itemId) { return favoritesData.customNames[itemId] || getLeafItemInfo(itemId)?.name || itemId }

function hideAllMenus() {
  folderMenu.visible = false
  itemMenu.visible = false
}

function showFolderMenu(e, folderId) {
  hideAllMenus()
  folderMenu.x = e.clientX
  folderMenu.y = e.clientY
  folderMenu.folderId = folderId
  folderMenu.visible = true
}

function showItemMenu(e, itemId, folderId) {
  hideAllMenus()
  itemMenu.x = e.clientX
  itemMenu.y = e.clientY
  itemMenu.itemId = itemId
  itemMenu.folderId = folderId
  itemMenu.visible = true
}

function onDragStart(e, itemId, folderId, idx) {
  dragState.draggingId = itemId
  dragState.srcFolderId = folderId
  dragState.srcIndex = idx
  e.dataTransfer.effectAllowed = 'move'
  e.dataTransfer.setData('text/plain', itemId)
}

function onDragOver(e, itemId, folderId, idx) {
  if (dragState.draggingId === itemId) return
  dragState.overId = itemId
  dragState.overFolderId = null
}

function onDragOverFolder(e, folderId) {
  if (!dragState.draggingId) return
  dragState.overFolderId = folderId
  dragState.overId = null
}

function onDragLeaveFolder(e, folderId) {
  if (dragState.overFolderId === folderId) {
    dragState.overFolderId = null
  }
}

function onDragEnd() {
  dragState.draggingId = null
  dragState.srcFolderId = null
  dragState.srcIndex = -1
  dragState.overId = null
  dragState.overFolderId = null
}

function onDrop(e, targetFolderId, targetIndex) {
  const srcItemId = dragState.draggingId
  const srcFolderId = dragState.srcFolderId
  const srcIndex = dragState.srcIndex
  onDragEnd()
  if (!srcItemId) return
  moveFavoriteItem(srcItemId, srcFolderId, srcIndex, targetFolderId, targetIndex)
}

function onDropOnFolder(e, folderId) {
  const srcItemId = dragState.draggingId
  const srcFolderId = dragState.srcFolderId
  const srcIndex = dragState.srcIndex
  onDragEnd()
  if (!srcItemId || srcFolderId === folderId) return
  let targetIndex
  if (folderId === 'ungrouped') {
    targetIndex = favoritesData.ungrouped.length
  } else {
    const folder = favoritesData.folders.find(f => f.id === folderId)
    targetIndex = folder ? folder.items.length : 0
  }
  moveFavoriteItem(srcItemId, srcFolderId, srcIndex, folderId, targetIndex)
}

function handleRenameFolder() {
  hideAllMenus()
  const folder = favoritesData.folders.find(f => f.id === folderMenu.folderId)
  if (!folder) return
  editDialog.itemId = null
  editDialog.originalName = folder.name
  editDialog.customName = folder.name
  editDialog._type = 'folder'
  editDialog._folderId = folder.id
  editDialog.visible = true
  nextTick(() => editInput.value?.focus())
}

function handleFolderMoveUp() {
  hideAllMenus()
  moveFavoriteFolderUp(folderMenu.folderId)
}

function handleFolderMoveDown() {
  hideAllMenus()
  moveFavoriteFolderDown(folderMenu.folderId)
}

function handleDeleteFolder() {
  hideAllMenus()
  const folder = favoritesData.folders.find(f => f.id === folderMenu.folderId)
  if (!folder) return
  confirm.title = '删除文件夹'
  confirm.message = `确定要删除文件夹「${folder.name}」吗？其中的收藏项将移至未分组。`
  confirm.onConfirm = () => {
    deleteFavoriteFolder(folder.id)
    confirm.visible = false
  }
  confirm.visible = true
}

function handleItemEdit() {
  hideAllMenus()
  const itemId = itemMenu.itemId
  const originalName = getLeafItemInfo(itemId)?.name || itemId
  editDialog.itemId = itemId
  editDialog.originalName = originalName
  editDialog.customName = favoritesData.customNames[itemId] || ''
  editDialog._type = 'item'
  editDialog.visible = true
  nextTick(() => editInput.value?.focus())
}

function handleItemMoveUp() {
  hideAllMenus()
  moveFavoriteItemUp(itemMenu.itemId, itemMenu.folderId)
}

function handleItemMoveDown() {
  hideAllMenus()
  moveFavoriteItemDown(itemMenu.itemId, itemMenu.folderId)
}

function handleItemDelete() {
  hideAllMenus()
  const name = getName(itemMenu.itemId)
  confirm.title = '删除收藏'
  confirm.message = `确定要删除收藏项「${name}」吗？`
  confirm.onConfirm = () => {
    removeFavorite(itemMenu.itemId)
    confirm.visible = false
  }
  confirm.visible = true
}

async function confirmEdit() {
  if (editDialog._type === 'folder') {
    const newName = editDialog.customName.trim()
    if (newName) {
      renameFavoriteFolder(editDialog._folderId, newName)
    }
  } else if (editDialog.itemId) {
    renameFavoriteItem(editDialog.itemId, editDialog.customName.trim())
  }
  editDialog.visible = false
}

function onClickOutside(e) {
  if ((folderMenu.visible || itemMenu.visible) && !e.target.closest('.fav-folder-menu') && !e.target.closest('.fav-item-more-btn') && !e.target.closest('.fav-folder-more-btn')) {
    hideAllMenus()
  }
}

onMounted(() => { document.addEventListener('click', onClickOutside) })
onBeforeUnmount(() => { document.removeEventListener('click', onClickOutside) })
</script>
