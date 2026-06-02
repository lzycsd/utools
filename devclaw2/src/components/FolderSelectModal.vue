<template>
  <div class="modal-overlay" @click.self="$emit('cancel')">
    <div class="modal-content" style="max-width: 400px;">
      <div class="modal-header">
        <h3><StarIcon :size="16" /> 选择收藏夹</h3>
        <button class="modal-close" @click="$emit('cancel')">×</button>
      </div>
      <div class="modal-body">
        <div class="folder-alias-section">
          <div class="folder-alias-label">收藏备注名称：</div>
          <input type="text" class="folder-alias-input" v-model="aliasName" :placeholder="defaultName" ref="aliasInput" />
        </div>
        <div class="folder-alias-section">
          <div class="folder-alias-label">功能名称：</div>
          <input type="text" class="folder-alias-input folder-readonly-input" :value="defaultName" readonly />
        </div>
        <div class="folder-select-divider"></div>
        <div v-for="folder in favoritesData.folders" :key="folder.id" class="folder-select-item" @click="selectFolder(folder.id)">
          <FolderOpenIcon :size="16" /> <span>{{ folder.name }}</span> <span style="font-size:11px;color:#999;">({{ folder.items.length }})</span>
        </div>
        <div class="folder-select-item" @click="selectFolder('ungrouped')">
          <BookmarkIcon :size="16" /> <span>未分组</span>
        </div>
        <div class="folder-select-divider"></div>
        <div class="folder-create-section">
          <div class="folder-create-label">新建文件夹并收藏：</div>
          <div class="folder-create-row">
            <input type="text" class="folder-create-input" v-model="newFolderName" placeholder="输入文件夹名称" @keydown.enter="createAndSelect" />
            <button class="folder-create-btn" @click="createAndSelect" :disabled="!newFolderName.trim()">创建并收藏</button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, nextTick, inject } from 'vue'
import { Star, FolderOpen, Bookmark } from 'lucide-vue-next'
import { getLeafItemInfo } from '@/utils'

const StarIcon = Star
const FolderOpenIcon = FolderOpen
const BookmarkIcon = Bookmark

const props = defineProps({ itemId: String })
const emit = defineEmits(['select', 'cancel', 'create-select'])

const { favoritesData } = inject('favorites')

const aliasName = ref('')
const newFolderName = ref('')
const aliasInput = ref(null)

const defaultName = computed(() => {
  if (!props.itemId) return ''
  return getLeafItemInfo(props.itemId)?.name || ''
})

function selectFolder(folderId) {
  emit('select', folderId, aliasName.value.trim())
}

function createAndSelect() {
  const name = newFolderName.value.trim()
  if (!name) return
  emit('create-select', name, aliasName.value.trim())
}

onMounted(async () => {
  await nextTick()
  aliasName.value = defaultName.value
  aliasInput.value?.focus()
})
</script>
