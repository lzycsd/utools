<template>
  <div class="tree-item" :class="'tree-level-' + level">
    <div class="tree-item-header" :class="{ active: isActive }" @click="handleHeaderClick">
      <span v-if="hasChildren" class="tree-toggle" :class="{ expanded: expanded }">
        <ChevronRightIcon :size="10" />
      </span>
      <span v-else class="tree-toggle hidden"></span>
      <span class="tree-icon"><component :is="iconComponent" :size="14" /></span>
      <span class="tree-name">{{ item.name }}</span>
      <span v-if="isLeaf" class="fav-star" :class="{ active: favoritedIds.has(item.id) }" @click.stop="$emit('toggle-fav', item.id)">
        <StarIcon :size="12" :fill="favoritedIds.has(item.id) ? 'currentColor' : 'none'" />
      </span>
    </div>
    <div v-if="hasChildren && expanded" class="tree-children expanded">
      <TreeItem v-for="child in sortedChildren" :key="child.id" :item="child" :level="level + 1" :parent-id="item.id" :active-menu-item-id="activeMenuItemId" :favorited-ids="favoritedIds" @select="(id) => $emit('select', item.id, id)" @toggle-fav="$emit('toggle-fav', $event)" />
    </div>
  </div>
</template>

<script setup>
import { ref, computed, inject } from 'vue'
import { ChevronRight, Star, Folder, FileText, ClipboardList, Wrench, Type, FileCode2, Lock, Palette, Database, Terminal, Diamond, Hash, Coffee, KeyRound, Clock, Globe, Braces, Route, CodeXml, ScrollText, Gem, FileTerminal, FileBraces, Cpu, CaseSensitive, Scissors } from 'lucide-vue-next'
import { useToolUsage } from '@/composables'

const ChevronRightIcon = ChevronRight
const StarIcon = Star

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

const props = defineProps({
  item: Object, level: { type: Number, default: 1 }, parentId: String,
  activeMenuItemId: String, favoritedIds: Set
})
const emit = defineEmits(['select', 'toggle-fav'])

const expanded = ref(false)
const { toolUsageData } = useToolUsage()
const settings = inject('settings')

if (props.level === 1 && settings?.directoryCollapseMode === 'expanded') {
  expanded.value = true
}

function handleHeaderClick() {
  if (hasChildren.value) {
    expanded.value = !expanded.value
  }
  emit('select', props.item.id)
}

const hasChildren = computed(() => props.item.children?.length > 0)
const isLeaf = computed(() => !hasChildren.value)
const iconComponent = computed(() => iconMap[props.item.icon] || FileText)

const isActive = computed(() => {
  return props.activeMenuItemId && props.item.id === props.activeMenuItemId
})

const sortedChildren = computed(() => {
  if (!hasChildren.value) return []
  const children = [...props.item.children]
  const rule = settings?.directorySortRule || 'none'
  if (rule !== 'frequency') return children
  return children.sort((a, b) => {
    const aCount = getItemUsage(a)
    const bCount = getItemUsage(b)
    const aHasCh = a.children?.length > 0
    const bHasCh = b.children?.length > 0
    if (aHasCh && !bHasCh) return 1
    if (!aHasCh && bHasCh) return -1
    return bCount - aCount
  })
})

function getItemUsage(item) {
  let count = 0
  if (item.tools?.length > 0) {
    item.tools.forEach(tid => { count += toolUsageData[tid.replace(/Tool$/, '')] || 0 })
  }
  if (item.children?.length > 0) {
    item.children.forEach(c => { count += getItemUsage(c) })
  }
  return count
}
</script>
