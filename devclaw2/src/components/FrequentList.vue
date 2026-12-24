<template>
  <div>
    <div v-if="sortedItems.length === 0" class="fav-empty">
      <FlameIcon :size="28" />
      <div>暂无使用记录</div>
      <div style="margin-top:4px;font-size:11px;color:#bbb;">使用功能后将自动统计</div>
    </div>
    <div v-for="item in sortedItems" :key="item.id" class="freq-item" @click="$emit('select', item.id)">
      <span class="freq-item-icon"><component :is="getIcon(item.icon)" :size="12" /></span>
      <span class="freq-item-name">{{ item.name }}</span>
      <span class="freq-count">{{ item.usageCount }}次</span>
      <span class="fav-star" :class="{ active: favoritedIds.has(item.id) }" @click.stop="$emit('toggle-fav', item.id)">
        <StarIcon :size="12" :fill="favoritedIds.has(item.id) ? 'currentColor' : 'none'" />
      </span>
    </div>
  </div>
</template>

<script setup>
import { computed, inject } from 'vue'
import { Flame, Star, Folder, FileText, ClipboardList, Wrench, Type, FileCode2, Lock, Palette, Database, Terminal, Diamond, Hash, Coffee, KeyRound, Clock, Globe, Braces, Route, CodeXml, ScrollText, Gem, FileTerminal, FileBraces, Cpu, CaseSensitive, Scissors } from 'lucide-vue-next'
import { getAllLeafItems } from '@/utils'

const FlameIcon = Flame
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

const props = defineProps({ favoritedIds: Set })
defineEmits(['select', 'toggle-fav'])

const { toolUsageData } = inject('toolUsage')

const sortedItems = computed(() => {
  const leaves = getAllLeafItems()
  return leaves.map(leaf => {
    let count = 0
    if (leaf.tools?.length > 0) {
      leaf.tools.forEach(tid => { count += toolUsageData[tid.replace(/Tool$/, '')] || 0 })
    }
    return { ...leaf, usageCount: count }
  }).filter(item => item.usageCount > 0).sort((a, b) => b.usageCount - a.usageCount)
})

function getIcon(iconName) { return iconMap[iconName] || FileText }
</script>
