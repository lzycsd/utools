<template>
  <div id="app">
    <aside class="sidebar">
      <div class="sidebar-header">
        <h1>DevClaw</h1>
        <p>开发者工具集</p>
      </div>
      <div class="sidebar-tabs">
        <div class="sidebar-tab" :class="{ active: currentTab === 'directory' }" @click="currentTab = 'directory'">
          <FolderIcon :size="14" /> 目录
        </div>
        <div class="sidebar-tab" :class="{ active: currentTab === 'favorites' }" @click="currentTab = 'favorites'">
          <StarIcon :size="14" /> 收藏
        </div>
        <div class="sidebar-tab" :class="{ active: currentTab === 'frequent' }" @click="currentTab = 'frequent'">
          <FlameIcon :size="14" /> 高频
        </div>
      </div>
      <div v-if="currentTab === 'directory'" class="sidebar-tab-content active">
        <nav class="tree-menu">
          <TreeItem v-for="item in menuData" :key="item.id" :item="item" :level="1" :active-tool="activeTool" :active-sub-tool="activeSubTool" :favorited-ids="favoritedIds" @select="handleSelect" @toggle-fav="handleToggleFav" />
        </nav>
      </div>
      <div v-if="currentTab === 'favorites'" class="sidebar-tab-content active">
        <div class="fav-scroll-area">
          <FavoritesList :favorited-ids="favoritedIds" @select="handleSelect" @toggle-fav="handleToggleFav" />
        </div>
        <div class="fav-add-folder-bar">
          <button class="fav-add-folder-btn" @click="handleAddFolder"><PlusIcon :size="12" /> 新建文件夹</button>
        </div>
      </div>
      <div v-if="currentTab === 'frequent'" class="sidebar-tab-content active">
        <FrequentList :favorited-ids="favoritedIds" @select="handleSelect" @toggle-fav="handleToggleFav" />
      </div>
    </aside>
    <main class="main-content">
      <div class="content-header">
        <h2>{{ currentToolName }}</h2>
        <button class="config-button-header" @click="settingsVisible = true" title="设置">
          <SettingsIcon :size="18" />
        </button>
      </div>
      <div class="content-body">
        <CasePanel v-if="activeTool === 'case'" />
        <FormatPanel v-else-if="activeTool === 'format'" :sub-tool="activeSubTool" @update:sub-tool="activeSubTool = $event" />
        <JsonPanel v-else-if="activeTool === 'json'" />
        <Base64Panel v-else-if="activeTool === 'base64'" />
        <TimestampPanel v-else-if="activeTool === 'timestamp'" />
        <HostsPanel v-else-if="activeTool === 'hosts'" />
      </div>
    </main>
  </div>
  <SettingsModal v-if="settingsVisible" @close="settingsVisible = false" />
  <PromptDialog v-if="prompt.visible" :title="prompt.title" :default-value="prompt.defaultValue" @confirm="prompt.onConfirm" @cancel="prompt.visible = false" />
  <ConfirmDialog v-if="confirm.visible" :title="confirm.title" :message="confirm.message" @confirm="confirm.onConfirm" @cancel="confirm.visible = false" />
  <FolderSelectModal v-if="folderSelect.visible" :item-id="folderSelect.itemId" @select="handleFolderSelect" @create-select="handleCreateAndSelect" @cancel="folderSelect.visible = false" />
</template>

<script setup>
import { ref, reactive, computed, onMounted, provide, nextTick } from 'vue'
import { Folder as FolderIcon, Star as StarIcon, Flame as FlameIcon, Settings as SettingsIcon, Plus as PlusIcon } from 'lucide-vue-next'
import { menuData, DEDICATED_PANELS, availableTools, getAllLeafItems, getLeafItemInfo, findItemById } from '@/utils'
import { useFavorites, useToolUsage, useSettings, useNotification } from '@/composables'
import TreeItem from '@/components/TreeItem.vue'
import FavoritesList from '@/components/FavoritesList.vue'
import FrequentList from '@/components/FrequentList.vue'
import CasePanel from '@/components/CasePanel.vue'
import FormatPanel from '@/components/FormatPanel.vue'
import JsonPanel from '@/components/JsonPanel.vue'
import Base64Panel from '@/components/Base64Panel.vue'
import TimestampPanel from '@/components/TimestampPanel.vue'
import HostsPanel from '@/components/HostsPanel.vue'
import SettingsModal from '@/components/SettingsModal.vue'
import PromptDialog from '@/components/PromptDialog.vue'
import ConfirmDialog from '@/components/ConfirmDialog.vue'
import FolderSelectModal from '@/components/FolderSelectModal.vue'

const currentTab = ref('directory')
const activeTool = ref('case')
const activeSubTool = ref(null)
const settingsVisible = ref(false)

const { favoritesData, loadFavorites, isFavorited, addFavorite, removeFavorite, addFavoriteFolder, renameFavoriteFolder, deleteFavoriteFolder, moveFavoriteFolderUp, moveFavoriteFolderDown, moveFavoriteItem, renameFavoriteItem, moveFavoriteItemUp, moveFavoriteItemDown } = useFavorites()
const { toolUsageData, loadToolUsage, recordUsage, getUsageCount } = useToolUsage()
const { settings } = useSettings()
const { notifications, showNotification } = useNotification()

const favoritedIds = computed(() => {
  const ids = new Set()
  favoritesData.folders.forEach(f => f.items.forEach(id => ids.add(id)))
  favoritesData.ungrouped.forEach(id => ids.add(id))
  return ids
})

const currentToolName = computed(() => {
  if (activeSubTool.value) {
    const parentItem = findItemById(menuData, activeTool.value)
    const subItem = parentItem?.children?.find(c => c.id === activeSubTool.value)
    return subItem?.name || parentItem?.name || ''
  }
  const item = findItemById(menuData, activeTool.value)
  return item?.name || ''
})

const prompt = reactive({ visible: false, title: '', defaultValue: '', onConfirm: () => {} })
const confirm = reactive({ visible: false, title: '', message: '', onConfirm: () => {} })
const folderSelect = reactive({ visible: false, itemId: null })

provide('favorites', { favoritesData, isFavorited, addFavorite, removeFavorite, addFavoriteFolder, renameFavoriteFolder, deleteFavoriteFolder, moveFavoriteFolderUp, moveFavoriteFolderDown, moveFavoriteItem, renameFavoriteItem, moveFavoriteItemUp, moveFavoriteItemDown })
provide('toolUsage', { toolUsageData, recordUsage, getUsageCount })
provide('notification', { notifications, showNotification })
provide('prompt', prompt)
provide('confirm', confirm)
provide('settings', settings)

function findFirstLeaf(item) {
  if (item.tools && item.tools.length > 0) return item
  if (item.children && item.children.length > 0) {
    return findFirstLeaf(item.children[0])
  }
  return null
}

function handleSelect(toolId, subToolId = null) {
  const clickedItem = findItemById(menuData, toolId)
  if (!clickedItem) return

  let targetTool = toolId
  let targetSub = subToolId

  if (clickedItem.tools && clickedItem.tools.length > 0) {
    const linkedTool = availableTools.find(t => t.id === clickedItem.tools[0])
    if (linkedTool) {
      const toolPanelId = linkedTool.id.replace(/Tool$/, '')
      if (DEDICATED_PANELS.includes(toolPanelId)) {
        targetTool = toolPanelId
        targetSub = null
      } else {
        targetTool = linkedTool.parent || linkedTool.id
        targetSub = linkedTool.parent ? clickedItem.tools[0] : null
      }
    }
  } else if (subToolId) {
    const subItem = findItemById(menuData, subToolId)
    if (subItem?.tools?.length > 0) {
      const linkedTool = availableTools.find(t => t.id === subItem.tools[0])
      if (linkedTool) {
        const toolPanelId = linkedTool.id.replace(/Tool$/, '')
        if (DEDICATED_PANELS.includes(toolPanelId)) {
          targetTool = toolPanelId
          targetSub = null
        } else {
          targetTool = linkedTool.parent || linkedTool.id
          targetSub = linkedTool.parent ? subItem.tools[0] : null
        }
      }
    }
  } else if (clickedItem.children && clickedItem.children.length > 0) {
    const firstLeaf = findFirstLeaf(clickedItem.children[0])
    if (firstLeaf) {
      const linkedTool = availableTools.find(t => t.id === firstLeaf.tools[0])
      if (linkedTool) {
        const toolPanelId = linkedTool.id.replace(/Tool$/, '')
        if (DEDICATED_PANELS.includes(toolPanelId)) {
          targetTool = toolPanelId
          targetSub = null
        } else {
          targetTool = linkedTool.parent || linkedTool.id
          targetSub = linkedTool.parent ? firstLeaf.tools[0] : null
        }
      }
    }
  }

  activeTool.value = targetTool
  activeSubTool.value = targetSub
}

function handleToggleFav(itemId) {
  if (isFavorited(itemId)) {
    removeFavorite(itemId)
  } else {
    folderSelect.itemId = itemId
    folderSelect.visible = true
  }
}

function handleFolderSelect(folderId, customName) {
  const itemId = folderSelect.itemId
  folderSelect.visible = false
  folderSelect.itemId = null
  nextTick(() => {
    if (itemId) {
      addFavorite(itemId, folderId, customName)
    }
  })
}

function handleCreateAndSelect(folderName, customName) {
  const itemId = folderSelect.itemId
  folderSelect.visible = false
  folderSelect.itemId = null
  nextTick(() => {
    const folderId = addFavoriteFolder(folderName)
    if (itemId) {
      addFavorite(itemId, folderId, customName)
    }
  })
}

function handleAddFolder() {
  prompt.title = '新建文件夹'
  prompt.defaultValue = ''
  prompt.onConfirm = (name) => {
    if (name?.trim()) addFavoriteFolder(name.trim())
    prompt.visible = false
  }
  prompt.visible = true
}

const FEATURE_ROUTE_MAP = {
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
  'hosts-manager': { tool: 'hosts', sub: null }
}

onMounted(() => {
  loadFavorites()
  loadToolUsage()
  if (settings.defaultNavTab && settings.defaultNavTab !== 'directory') {
    currentTab.value = settings.defaultNavTab
  }
  if (window.utools && window.utools.onPluginEnter) {
    window.utools.onPluginEnter(({ code }) => {
      const route = FEATURE_ROUTE_MAP[code]
      if (route) {
        activeTool.value = route.tool
        activeSubTool.value = route.sub
      }
    })
  }
})
</script>
