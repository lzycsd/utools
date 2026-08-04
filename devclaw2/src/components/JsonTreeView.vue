<template>
  <div class="json-tree-view" @mouseleave="hoveredLine = -1">
    <div
      v-for="(line, idx) in visibleLines"
      :key="idx"
      class="json-line"
      :class="{
        'bracket-match-region': isInHoverRange(idx),
        'bracket-pair-line': isBracketPairLine(idx),
        'bracket-open-line': line.bracket === '{' || line.bracket === '[',
        'bracket-close-line': line.bracket === '}' || line.bracket === ']'
      }"
      @mouseenter="onLineHover(idx)"
    >
      <div class="line-gutter">
        <span class="line-number">{{ idx + 1 }}</span>
        <span
          v-if="line.foldable"
          class="fold-control"
          @click.stop="toggleFold(idx)"
        >
          <span v-if="isFolded(idx)">&#9654;</span>
          <span v-else>&#9660;</span>
        </span>
      </div>
      <div
        class="line-content"
        :style="{ paddingLeft: (line.indent || 0) * 2 + 'ch' }"
      >
        <template v-if="isFolded(idx) && isFoldStart(idx)">
          <span class="json-bracket" :class="{ 'bracket-highlight': isBracketPairLine(idx) }">{{ line.bracket }}</span>
          <span class="folded-ellipsis" @click.stop="toggleFold(idx)">...</span>
          <span class="json-bracket" :class="{ 'bracket-highlight': isBracketPairLine(idx) }">{{ line.bracket === '{' ? '}' : ']' }}</span>
        </template>
        <template v-else>
          <span
            v-for="(part, pIdx) in line.parts"
            :key="pIdx"
            :class="{
              'json-key': part.type === 'key',
              'json-string': part.type === 'string',
              'json-number': part.type === 'number',
              'json-boolean': part.type === 'boolean',
              'json-null': part.type === 'null',
              'json-bracket': part.type === 'bracket',
              'json-colon': part.type === 'colon',
              'json-comma': part.type === 'comma',
              'bracket-highlight': part.type === 'bracket' && isBracketPairLine(idx)
            }"
          >{{ part.text }}</span>
        </template>
      </div>
    </div>
    <div v-if="visibleLines.length === 0" class="empty-state">暂无数据</div>
  </div>
</template>

<script setup>
import { ref, computed, watch } from 'vue'

const props = defineProps({
  json: { type: String, default: '' }
})

const hoveredLine = ref(-1)
const foldStates = ref({})

watch(() => props.json, () => {
  foldStates.value = {}
})

function parseJsonTree(formattedJson) {
  if (!formattedJson || !formattedJson.trim()) return { lines: [], foldMap: {} }

  let data
  try {
    data = JSON.parse(formattedJson)
  } catch {
    return { lines: [], foldMap: {} }
  }

  const lines = []
  const foldNodes = []

  const indentSize = 2

  function walk(value, indent, key, isLast) {
    const prefix = ' '.repeat(indent)

    if (typeof value === 'object' && value !== null) {
      const keyText = key !== undefined ? `"${key}"` : ''
      const suffix = keyText ? ': ' : ''
      const displayKey = keyText + suffix

      if (Array.isArray(value)) {
        if (value.length === 0) {
          const text = `${prefix}${displayKey}[]`
          lines.push({
            text,
            indent,
            content: text.trimStart(),
            foldable: false,
            bracket: null,
            key: key
          })
          return
        }
        const openLineIdx = lines.length
        const openText = `${prefix}${displayKey}[`
        lines.push({
          text: openText,
          indent,
          content: openText.trimStart(),
          foldable: value.length > 0,
          bracket: '[',
          key: key
        })

        value.forEach((item, i) => {
          walk(item, indent + indentSize, undefined, i === value.length - 1)
        })

        const closeLineIdx = lines.length
        const closeText = `${prefix}]${isLast === false ? ',' : ''}`
        lines.push({
          text: closeText,
          indent,
          content: closeText.trimStart(),
          foldable: false,
          bracket: ']'
        })

        if (closeLineIdx - openLineIdx > 1) {
          const node = { openLine: openLineIdx, closeLine: closeLineIdx }
          foldNodes.push(node)
          lines[openLineIdx].foldNodeIdx = foldNodes.length - 1
          lines[closeLineIdx].foldNodeIdx = foldNodes.length - 1
        }
      } else {
        const entries = Object.entries(value)
        const keyText = key !== undefined ? `"${key}"` : ''
        const suffix = keyText ? ': ' : ''
        const displayKey = keyText + suffix

        if (entries.length === 0) {
          const text = `${prefix}${displayKey}{}`
          lines.push({
            text,
            indent,
            content: text.trimStart(),
            foldable: false,
            bracket: null,
            key: key
          })
          return
        }
        const openLineIdx = lines.length
        const openText = `${prefix}${displayKey}{`
        lines.push({
          text: openText,
          indent,
          content: openText.trimStart(),
          foldable: entries.length > 0,
          bracket: '{',
          key: key
        })

        entries.forEach(([k, v], i) => {
          walk(v, indent + indentSize, k, i === entries.length - 1)
        })

        const closeLineIdx = lines.length
        const closeText = `${prefix}}${isLast === false ? ',' : ''}`
        lines.push({
          text: closeText,
          indent,
          content: closeText.trimStart(),
          foldable: false,
          bracket: '}'
        })

        if (closeLineIdx - openLineIdx > 1) {
          const node = { openLine: openLineIdx, closeLine: closeLineIdx }
          foldNodes.push(node)
          lines[openLineIdx].foldNodeIdx = foldNodes.length - 1
          lines[closeLineIdx].foldNodeIdx = foldNodes.length - 1
        }
      }
    } else {
      let valStr
      let valType = 'string'
      if (value === null) {
        valStr = 'null'
        valType = 'null'
      } else if (typeof value === 'boolean') {
        valStr = String(value)
        valType = 'boolean'
      } else if (typeof value === 'number') {
        valStr = String(value)
        valType = 'number'
      } else {
        valStr = `"${value}"`
      }

      const lineStr = key !== undefined ? `"${key}": ${valStr}` : valStr
      const text = `${prefix}${lineStr}${isLast === false ? ',' : ''}`
      const parts = buildParts(key, valStr, valType, isLast)
      lines.push({
        text,
        indent,
        content: text.trimStart(),
        foldable: false,
        bracket: null,
        key: key,
        parts
      })
    }
  }

  walk(data, 0, undefined, true)

  return { lines, foldNodes }
}

function buildParts(key, valStr, valType, isLast) {
  const parts = []
  if (key !== undefined) {
    parts.push({ type: 'key', text: `"${key}"` })
    parts.push({ type: 'colon', text: ': ' })
  }
  parts.push({ type: valType, text: valStr })
  if (isLast === false) {
    parts.push({ type: 'comma', text: ',' })
  }
  return parts
}

const parsed = computed(() => {
  return parseJsonTree(props.json)
})

const lines = computed(() => parsed.value.lines)
const foldNodes = computed(() => parsed.value.foldNodes)

function isFolded(lineIdx) {
  const line = lines.value[lineIdx]
  if (!line || line.foldNodeIdx === undefined) return false
  const node = foldNodes.value[line.foldNodeIdx]
  if (!node) return false
  return foldStates.value[line.foldNodeIdx] === true
}

function isFoldStart(lineIdx) {
  const line = lines.value[lineIdx]
  return line && line.foldNodeIdx !== undefined && foldNodes.value[line.foldNodeIdx]?.openLine === lineIdx
}

function toggleFold(lineIdx) {
  const line = lines.value[lineIdx]
  if (!line || line.foldNodeIdx === undefined) return
  const node = foldNodes.value[line.foldNodeIdx]
  if (!node) return
  const key = line.foldNodeIdx
  foldStates.value = { ...foldStates.value, [key]: !foldStates.value[key] }
}

const bracketPairs = computed(() => {
  const pairs = []
  for (const node of foldNodes.value) {
    pairs.push({ open: node.openLine, close: node.closeLine })
  }
  return pairs
})

function findMatchingBracket(lineIdx) {
  for (const pair of bracketPairs.value) {
    if (pair.open === lineIdx) return pair.close
    if (pair.close === lineIdx) return pair.open
  }
  return -1
}

function isInHoverRange(lineIdx) {
  if (hoveredLine.value < 0) return false
  const match = findMatchingBracket(hoveredLine.value)
  if (match < 0) return false
  const min = Math.min(hoveredLine.value, match)
  const max = Math.max(hoveredLine.value, match)
  return lineIdx >= min && lineIdx <= max
}

function isBracketPairLine(lineIdx) {
  if (hoveredLine.value < 0) return false
  const match = findMatchingBracket(hoveredLine.value)
  if (match < 0) return false
  return lineIdx === hoveredLine.value || lineIdx === match
}

function onLineHover(lineIdx) {
  const line = lines.value[lineIdx]
  if (line && line.bracket) {
    hoveredLine.value = lineIdx
  } else {
    hoveredLine.value = -1
  }
}

const visibleLines = computed(() => {
  const result = []
  for (let i = 0; i < lines.value.length; i++) {
    const line = lines.value[i]
    const folded = isFolded(i)
    const foldStart = isFoldStart(i)

    let hidden = false
    if (!foldStart && folded) {
      hidden = true
    }

    if (!hidden) {
      let displayLine = { ...line, folded: false, foldable: false }
      if (foldStart && folded) {
        displayLine.folded = true
        displayLine.foldable = true
      } else if (foldStart) {
        displayLine.foldable = true
      }

      if (!displayLine.parts) {
        displayLine.parts = buildDisplayParts(displayLine)
      }

      result.push(displayLine)
    }
  }
  return result
})

function buildDisplayParts(line) {
  const parts = []
  const text = line.content || line.text

  if (line.bracket === '{' || line.bracket === '[' || line.bracket === '}' || line.bracket === ']') {
    const beforeBracketMatch = text.match(/^(.*?)([\[\]{}])$/)
    if (beforeBracketMatch && beforeBracketMatch[1].trim()) {
      const before = beforeBracketMatch[1]
      if (before.includes('": ')) {
        const keyMatch = before.match(/^"(.*?)":\s*$/)
        if (keyMatch) {
          parts.push({ type: 'key', text: `"${keyMatch[1]}"` })
          parts.push({ type: 'colon', text: ': ' })
        } else {
          parts.push({ type: 'text', text: before })
        }
      } else {
        parts.push({ type: 'text', text: before })
      }
    }
    let comma = ''
    let bracketChar = line.bracket
    const commaMatch = text.match(/[}\]](,)$/)
    if (commaMatch) {
      comma = commaMatch[1]
    } else {
      const endMatch = text.match(/[\]}]$/)
      if (!endMatch) {
        const altMatch = text.match(/([\[\]{}]).*?(,?)$/)
        if (altMatch) {
          bracketChar = altMatch[1]
          comma = altMatch[2]
        }
      }
    }
    parts.push({ type: 'bracket', text: bracketChar })
    if (comma) {
      parts.push({ type: 'comma', text: comma })
    }
    return parts
  }

  if (text.startsWith('"') && text.includes('": ')) {
    const colonIdx = text.indexOf('": ')
    const keyStr = text.substring(0, colonIdx + 1)
    const valStr = text.substring(colonIdx + 2)
    parts.push({ type: 'key', text: keyStr })
    parts.push({ type: 'colon', text: ': ' })

    if (valStr.startsWith('"')) {
      parts.push({ type: 'string', text: valStr.replace(/,(\s*)$/, '') })
    } else if (valStr === 'true' || valStr === 'false') {
      parts.push({ type: 'boolean', text: valStr.replace(/,(\s*)$/, '') })
    } else if (valStr === 'null') {
      parts.push({ type: 'null', text: 'null' })
    } else if (/^-?\d+(\.\d+)?([eE][+-]?\d+)?$/.test(valStr.replace(/,(\s*)$/, ''))) {
      parts.push({ type: 'number', text: valStr.replace(/,(\s*)$/, '') })
    } else {
      parts.push({ type: 'string', text: valStr.replace(/,(\s*)$/, '') })
    }

    const commaMatch = text.match(/,(\\s*)?$/)
    if (commaMatch) {
      parts.push({ type: 'comma', text: ',' })
    }
    return parts
  }

  parts.push({ type: 'text', text })
  return parts
}
</script>

<style scoped>
.json-tree-view {
  font-family: 'Courier New', Consolas, 'Source Code Pro', monospace;
  font-size: 13px;
  line-height: 1.7;
  background: #fafafa;
  border: 1px solid #ddd;
  border-radius: 4px;
  overflow: auto;
  user-select: none;
  min-height: 250px;
  max-height: 100%;
}

.json-line {
  display: flex;
  min-height: 22px;
  border-bottom: 1px solid transparent;
  transition: background 0.1s ease;
}

.json-line.bracket-match-region {
  background: #e3f2fd;
}

.json-line.bracket-pair-line {
  background: #bbdefb;
}

.line-gutter {
  display: flex;
  align-items: center;
  justify-content: flex-start;
  width: 48px;
  min-width: 48px;
  padding: 0 4px;
  background: #f0f0f0;
  border-right: 1px solid #e0e0e0;
  flex-shrink: 0;
  user-select: none;
  gap: 2px;
}

.line-number {
  font-size: 11px;
  color: #999;
  text-align: left;
  min-width: 24px;
}

.fold-control {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 16px;
  height: 16px;
  font-size: 10px;
  color: #888;
  cursor: pointer;
  border-radius: 2px;
  transition: all 0.15s;
  flex-shrink: 0;
}

.fold-control:hover {
  background: #d0d0d0;
  color: #333;
}

.line-content {
  flex: 1;
  padding: 0 8px;
  white-space: pre;
  cursor: default;
}

.json-key {
  color: #0451a5;
}

.json-string {
  color: #0a7500;
}

.json-number {
  color: #098658;
}

.json-boolean {
  color: #0000ff;
}

.json-null {
  color: #808080;
}

.json-bracket {
  color: #333;
  font-weight: 600;
}

.json-colon {
  color: #333;
}

.json-comma {
  color: #333;
}

.bracket-highlight {
  background: #ffeb3b;
  border-radius: 2px;
  padding: 0 1px;
}

.folded-ellipsis {
  cursor: pointer;
  color: #1976d2;
  font-weight: 600;
  padding: 0 4px;
  user-select: none;
}

.folded-ellipsis:hover {
  background: #e3f2fd;
  border-radius: 2px;
}

.empty-state {
  padding: 60px 20px;
  text-align: center;
  color: #999;
  font-size: 13px;
}

.bracket-open-line .line-gutter {
  background: #e8e8e8;
}

.bracket-close-line .line-gutter {
  background: #e8e8e8;
}
</style>