<template>
  <div class="tool-panel active json-panel" :class="'theme-' + currentTheme">
    <div class="json-toolbar">
      <div class="toolbar-left">
        <button class="primary" @click="toolAction('format')">格式化</button>
        <button @click="toolAction('minify')">压缩</button>
        <button @click="toolAction('validate')">校验</button>
        <span class="toolbar-sep"></span>
        <button @click="toolAction('escape')">转义</button>
        <button @click="toolAction('unescape')">反转义</button>
        <span class="toolbar-sep"></span>
        <button @click="toolAction('toCsv')">转 CSV</button>
        <button @click="toolAction('fromCsv')">CSV→JSON</button>
        <button @click="toolAction('toExcel')">JSON→Excel</button>
        <button @click="toolAction('fromExcel')">Excel→JSON</button>
        <button @click="toolAction('toXml')">转 XML</button>
        <button @click="toolAction('fromXml')">XML→JSON</button>
        <button @click="toolAction('toYaml')">转 YAML</button>
        <button @click="toolAction('fromYaml')">YAML→JSON</button>
        <span class="toolbar-sep"></span>
        <button @click="toolAction('clear')">清空</button>
        <button @click="addDemo">示例</button>
        <button @click="copyContent">复制</button>
      </div>
    </div>
    <div class="json-editor-wrapper">
      <div class="editor-gutter" ref="gutterRef"></div>
      <div class="editor-main">
        <div class="editor-highlight" ref="highlightRef"></div>
        <textarea
          ref="textareaRef"
          class="editor-textarea"
          spellcheck="false"
          autocorrect="off"
          autocapitalize="off"
          placeholder="在此输入、粘贴 JSON 数据…"
          @input="onInput"
          @scroll="onScroll"
          @keydown="onKeydown"
          @click="onCursorMove"
          @keyup="onCursorMove"
        ></textarea>
        <div v-if="hoverPreview.visible" class="fold-hover-preview" :style="{ top: hoverPreview.top + 'px', left: hoverPreview.left + 'px' }" @mouseleave="hideFoldHoverPreview">
          <div class="fold-hover-content" v-html="hoverPreview.html"></div>
        </div>
      </div>
    </div>
    <NotificationArea panel-id="json" />
  </div>
</template>

<script setup>
import { ref, inject, computed, onMounted, onUnmounted, nextTick } from 'vue'
import { handleJsonAction } from '@/utils'
import NotificationArea from './NotificationArea.vue'

const { recordUsage } = inject('toolUsage')
const { showNotification } = inject('notification')
const settings = inject('settings')

const textareaRef = ref(null)
const gutterRef = ref(null)
const highlightRef = ref(null)

const currentTheme = computed(() => settings?.jsonTheme || 'light')
const editorText = ref('')

const HOVER_DELAY_KEY = 'jsonEditorHoverDelay'
const hoverDelay = ref(400)
try {
  const saved = utools.dbStorage.getItem(HOVER_DELAY_KEY)
  if (saved && typeof saved === 'number') hoverDelay.value = saved
} catch (e) {}

function saveHoverDelay() {
  try {
    utools.dbStorage.setItem(HOVER_DELAY_KEY, hoverDelay.value)
  } catch (e) {}
}

const hoverPreview = ref({ visible: false, top: 0, left: 0, html: '' })
let hoverTimer = null

function clearHoverTimer() {
  if (hoverTimer) {
    clearTimeout(hoverTimer)
    hoverTimer = null
  }
}

function showFoldHoverPreview(foldStart, rect) {
  clearHoverTimer()
  hoverTimer = setTimeout(() => {
    const ta = getTextarea()
    if (!ta) return
    const text = ta.value
    const rangeInfo = foldedRanges.get(foldStart)
    if (!rangeInfo) return
    const end = typeof rangeInfo === 'object' ? rangeInfo.end : rangeInfo
    const lines = text.split('\n')
    const foldedContent = lines.slice(foldStart, end + 1).join('\n')
    const hl = highlightRef.value
    const topOffset = rect ? rect.bottom - (hl ? hl.getBoundingClientRect().top : 0) + 4 : 20
    const leftOffset = rect ? rect.left - (hl ? hl.getBoundingClientRect().left : 0) : 60
    hoverPreview.value = {
      visible: true,
      top: topOffset,
      left: leftOffset,
      html: highlightJSON(foldedContent)
    }
  }, hoverDelay.value)
}

function hideFoldHoverPreview() {
  clearHoverTimer()
  hoverPreview.value = { visible: false, top: 0, left: 0, html: '' }
}

const foldedRanges = new Map()

function getTextarea() {
  return textareaRef.value
}

function onInput() {
  const ta = getTextarea()
  if (!ta) return
  editorText.value = ta.value
  foldedRanges.clear()
  refreshEditor()
}

function onScroll() {
  const ta = getTextarea()
  const hl = highlightRef.value
  const gutter = gutterRef.value
  if (ta && hl) hl.scrollTop = ta.scrollTop
  if (ta && gutter) gutter.scrollTop = ta.scrollTop
}

function onKeydown(e) {
  if (e.key === 'Tab') {
    e.preventDefault()
    const ta = getTextarea()
    if (!ta) return
    const start = ta.selectionStart
    const end = ta.selectionEnd
    const before = ta.value.substring(0, start)
    const after = ta.value.substring(end)
    ta.value = before + '  ' + after
    ta.selectionStart = ta.selectionEnd = start + 2
    editorText.value = ta.value
    refreshEditor()
  }
}

function onCursorMove() {
  highlightBrackets()
  highlightCaretRow()
}

function highlightCaretRow() {
  const hl = highlightRef.value
  const gutter = gutterRef.value
  if (!hl) return
  const ta = getTextarea()
  if (!ta) return

  hl.querySelectorAll('.editor-line.caret-row').forEach(el => {
    el.classList.remove('caret-row')
    el.style.backgroundColor = ''
  })
  if (gutter) {
    gutter.querySelectorAll('.gutter-line.caret-row').forEach(el => {
      el.classList.remove('caret-row')
    })
  }

  const pos = ta.selectionStart
  const text = ta.value
  const lines = text.substring(0, pos).split('\n')
  const lineIndex = lines.length - 1

  const lineEls = hl.querySelectorAll('.editor-line')
  const gutterLines = gutter ? gutter.querySelectorAll('.gutter-line') : []
  if (lineEls[lineIndex]) {
    lineEls[lineIndex].classList.add('caret-row')
    lineEls[lineIndex].style.backgroundColor = 'var(--caret-row-bg)'
  }
  if (gutterLines[lineIndex]) {
    gutterLines[lineIndex].classList.add('caret-row')
  }
}

function htmlEncode(str) {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

function highlightJSON(text) {
  const lines = text.split('\n')
  const result = []
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]
    let highlighted = ''
    let j = 0
    while (j < line.length) {
      const ch = line[j]
      const remaining = line.substring(j)

      const strMatch = remaining.match(/^"((?:[^"\\]|\\.)*)"/)
      if (strMatch) {
        const fullStr = strMatch[0]
        const afterQuote = line.substring(j + fullStr.length)
        if (afterQuote.trimStart().startsWith(':')) {
          highlighted += '<span class="hl-key">' + htmlEncode(fullStr) + '</span>'
        } else {
          highlighted += '<span class="hl-string">' + htmlEncode(fullStr) + '</span>'
        }
        j += fullStr.length
        continue
      }

      const numMatch = remaining.match(/^-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?(?=\s*(?:[,\}\]\s]|$))/)
      if (numMatch && numMatch.index === 0) {
        highlighted += '<span class="hl-number">' + htmlEncode(numMatch[0]) + '</span>'
        j += numMatch[0].length
        continue
      }

      const boolMatch = remaining.match(/^(true|false|null)(?=\s*(?:[,\}\]\s]|$))/)
      if (boolMatch && boolMatch.index === 0) {
        highlighted += '<span class="hl-bool">' + htmlEncode(boolMatch[0]) + '</span>'
        j += boolMatch[0].length
        continue
      }

      if (/[{}[\],:]/.test(ch)) {
        highlighted += '<span class="hl-symbol">' + htmlEncode(ch) + '</span>'
        j++
        continue
      }

      highlighted += htmlEncode(ch)
      j++
    }
    result.push('<span class="editor-line" data-line="' + i + '">' + (highlighted || '&nbsp;') + '</span>')
  }
  return result.join('')
}

function getFoldableRanges(text) {
  const lines = text.split('\n')
  const ranges = []
  const stack = []

  for (let i = 0; i < lines.length; i++) {
    const trimmed = lines[i].trim()
    if (!trimmed) continue

    const hasOpenCurly = trimmed.includes('{')
    const hasCloseCurly = trimmed.includes('}')
    const hasOpenSquare = trimmed.includes('[')
    const hasCloseSquare = trimmed.includes(']')

    if (hasOpenCurly && !hasCloseCurly) {
      stack.push({ start: i, char: '{' })
    } else if (hasOpenSquare && !hasCloseSquare) {
      stack.push({ start: i, char: '[' })
    }

    if (/^\s*[}\]]/.test(trimmed)) {
      if (stack.length > 0) {
        const range = stack.pop()
        if (i - range.start > 1) {
          ranges.push({ start: range.start, end: i, char: range.char })
        }
      }
    }
  }
  return ranges
}

function getFoldSummary(text, startLine, endLine, foldChar) {
  const lines = text.split('\n')
  if (foldChar === '{') {
    for (let i = startLine + 1; i <= endLine; i++) {
      const trimmed = lines[i] ? lines[i].trim() : ''
      if (trimmed && trimmed !== '}' && trimmed !== '},') {
        const colonIdx = trimmed.indexOf(':')
        if (colonIdx > 0) {
          const key = trimmed.substring(0, colonIdx).trim().replace(/^"|"$/g, '')
          return '{ "' + key + '": ... }'
        }
        return '{ ... }'
      }
    }
    return '{ ... }'
  } else if (foldChar === '[') {
    let count = 0
    for (let i = startLine + 1; i <= endLine; i++) {
      const trimmed = lines[i] ? lines[i].trim() : ''
      if (trimmed && trimmed !== ']' && trimmed !== '],') {
        count++
      }
    }
    return '[' + count + ' items]'
  }
  return '...'
}

function renderGutter() {
  const gutter = gutterRef.value
  if (!gutter) return
  const ta = getTextarea()
  if (!ta) return
  const text = ta.value
  const lines = text.split('\n')
  const totalLines = lines.length
  const foldables = getFoldableRanges(text)

  gutter.innerHTML = ''

  const foldableSet = new Set()
  for (const r of foldables) {
    foldableSet.add(r.start)
  }

  const numWidth = Math.max(3, String(totalLines).length) * 8 + 8
  const gutterWidth = numWidth + 18 + 8
  gutter.style.width = gutterWidth + 'px'

  for (let i = 0; i < totalLines; i++) {
    const lineNum = document.createElement('div')
    lineNum.className = 'gutter-line'
    lineNum.dataset.line = i

    const numSpan = document.createElement('span')
    numSpan.className = 'gutter-num'
    numSpan.textContent = String(i + 1)
    numSpan.style.width = numWidth + 'px'
    lineNum.appendChild(numSpan)

    if (foldableSet.has(i)) {
      const foldBtn = document.createElement('span')
      const isFolded = foldedRanges.has(i)
      foldBtn.className = 'gutter-fold ' + (isFolded ? 'folded' : 'expanded')
      foldBtn.textContent = isFolded ? '\u25B6' : '\u25BC'
      foldBtn.addEventListener('click', (e) => {
        e.stopPropagation()
        toggleFold(i)
      })
      lineNum.appendChild(foldBtn)
    }

    gutter.appendChild(lineNum)
  }
}

function toggleFold(startLine) {
  hideFoldHoverPreview()
  if (foldedRanges.has(startLine)) {
    foldedRanges.delete(startLine)
  } else {
    const foldables = getFoldableRanges(getTextarea().value)
    const range = foldables.find(r => r.start === startLine)
    if (range) {
      foldedRanges.set(startLine, { end: range.end, char: range.char })
    }
  }
  refreshEditor()
}

function applyFolds() {
  const container = highlightRef.value
  const gutter = gutterRef.value
  if (!container) return
  const lines = container.querySelectorAll('.editor-line')
  const gutterLines = gutter ? gutter.querySelectorAll('.gutter-line') : []
  const ta = getTextarea()
  const text = ta ? ta.value : ''
  for (const [start, rangeInfo] of foldedRanges) {
    const end = typeof rangeInfo === 'object' ? rangeInfo.end : rangeInfo
    const foldChar = typeof rangeInfo === 'object' ? rangeInfo.char : '{'
    for (let i = start + 1; i <= end; i++) {
      const line = lines[i]
      if (line) line.style.display = 'none'
      const gLine = gutterLines[i]
      if (gLine) gLine.style.display = 'none'
    }
    const startLine = lines[start]
    if (startLine) {
      startLine.classList.add('line-folded')
      const existing = startLine.querySelector('.fold-ellipsis')
      if (!existing) {
        const ellipsis = document.createElement('span')
        ellipsis.className = 'fold-ellipsis'
        const summary = getFoldSummary(text, start, end, foldChar)
        ellipsis.textContent = ' ' + summary + ' '
        ellipsis.dataset.foldStart = start
        ellipsis.addEventListener('click', () => toggleFold(start))
        ellipsis.addEventListener('mouseenter', (e) => {
          showFoldHoverPreview(start, ellipsis.getBoundingClientRect())
        })
        ellipsis.addEventListener('mouseleave', () => {
          hideFoldHoverPreview()
        })
        const symbols = startLine.querySelectorAll('.hl-symbol')
        if (symbols.length > 0) {
          symbols[symbols.length - 1].after(ellipsis)
        } else {
          startLine.appendChild(ellipsis)
        }
      }
    }
  }
}

function refreshEditor() {
  const ta = getTextarea()
  const hl = highlightRef.value
  if (!ta || !hl) return

  const text = ta.value
  hl.innerHTML = highlightJSON(text)
  renderGutter()
  applyFolds()
  highlightBrackets()
  highlightCaretRow()
}

function findMatchingBracket(text, pos) {
  const char = text[pos]
  if (!char) return -1

  const forward = { '{': '}', '[': ']' }
  const backward = { '}': '{', ']': '[' }

  if (forward[char]) {
    let depth = 1
    const close = forward[char]
    let i = pos + 1
    while (i < text.length) {
      if (text[i] === char) depth++
      else if (text[i] === close) depth--
      if (depth === 0) return i
      i++
    }
    return -1
  }

  if (backward[char]) {
    let depth = 1
    const open = backward[char]
    let i = pos - 1
    while (i >= 0) {
      if (text[i] === char) depth++
      else if (text[i] === open) depth--
      if (depth === 0) return i
      i--
    }
    return -1
  }

  return -1
}

function highlightBrackets() {
  const hl = highlightRef.value
  if (!hl) return

  hl.querySelectorAll('.bracket-highlight').forEach(el => {
    const parent = el.parentElement
    if (parent) {
      parent.replaceChild(document.createTextNode(el.textContent || ''), el)
      parent.normalize()
    }
  })

  hl.querySelectorAll('.bracket-range-highlight').forEach(el => {
    el.classList.remove('bracket-range-highlight')
  })

  const ta = getTextarea()
  if (!ta) return
  const pos = ta.selectionStart
  const text = ta.value
  if (pos === null || pos === undefined) return

  let checkPos = pos
  let char = text[checkPos]
  const brackets = new Set(['{', '}', '[', ']'])
  if (!char || !brackets.has(char)) {
    checkPos = pos - 1
    char = text[checkPos]
    if (!char || !brackets.has(char)) return
  }

  const matchPos = findMatchingBracket(text, checkPos)
  if (matchPos === -1) return

  const lines = text.substring(0, checkPos + 1).split('\n')
  const checkLine = lines.length - 1
  const checkCol = lines[checkLine].length

  const matchLines = text.substring(0, matchPos + 1).split('\n')
  const matchLine = matchLines.length - 1
  const matchCol = matchLines[matchLine].length

  const lineEls = hl.querySelectorAll('.editor-line')
  const minLine = Math.min(checkLine, matchLine)
  const maxLine = Math.max(checkLine, matchLine)

  for (let i = minLine; i <= maxLine; i++) {
    if (lineEls[i]) {
      lineEls[i].classList.add('bracket-range-highlight')
    }
  }

  if (lineEls[checkLine]) {
    highlightCharInLine(lineEls[checkLine], checkCol)
  }
  if (lineEls[matchLine] && matchLine !== checkLine) {
    highlightCharInLine(lineEls[matchLine], matchCol)
  } else if (lineEls[matchLine] && matchLine === checkLine) {
    const minCol = Math.min(checkCol, matchCol)
    const maxCol = Math.max(checkCol, matchCol)
    highlightCharInLine(lineEls[matchLine], minCol)
    highlightCharInLine(lineEls[matchLine], maxCol)
  }
}

function highlightCharInLine(lineEl, col) {
  const spans = lineEl.querySelectorAll('span')
  let charIndex = 0
  for (const span of spans) {
    if (span.classList.contains('bracket-highlight')) continue
    const text = span.textContent || ''
    const nextIndex = charIndex + text.length
    if (col >= charIndex && col < nextIndex) {
      const offset = col - charIndex
      const before = text.substring(0, offset)
      const matchChar = text[offset]
      const after = text.substring(offset + 1)
      if (matchChar) {
        span.innerHTML = htmlEncode(before)
          + '<span class="bracket-highlight">' + htmlEncode(matchChar) + '</span>'
          + htmlEncode(after)
      }
      break
    }
    charIndex = nextIndex
  }
}

function toolAction(action) {
  const ta = getTextarea()
  if (!ta) return

  if (!ta.value && action !== 'validate' && action !== 'clear') {
    showNotification('json', '请输入 JSON 数据', 'warning')
    return
  }

  try {
    if (action === 'clear') {
      ta.value = ''
      editorText.value = ''
      foldedRanges.clear()
      refreshEditor()
      ta.focus()
      return
    }

    const result = handleJsonAction(action, ta.value)

    if (action === 'validate') {
      recordUsage('json')
      showNotification('json', result.message, result.success ? 'success' : 'error')
      return
    }

    ta.value = result
    editorText.value = result
    foldedRanges.clear()
    recordUsage('json')
    refreshEditor()
    showNotification('json', '操作完成', 'success')

    if (action === 'format') {
      ta.focus()
    }
  } catch (e) {
    showNotification('json', '操作失败: ' + e.message, 'error')
  }
}

function addDemo() {
  const ta = getTextarea()
  if (!ta) return
  const demoObj = {
    "name": "Alice",
    "age": 28,
    "email": "alice@example.com",
    "isActive": true,
    "address": {
      "city": "Beijing",
      "zip": "100000"
    },
    "hobbies": ["reading", "coding", "photography"],
    "scores": [95, 88, 92],
    "metadata": null
  }
  const demo = JSON.stringify(demoObj, null, 2)
  ta.value = demo
  editorText.value = demo
  foldedRanges.clear()
  ta.focus()
  refreshEditor()
}

function copyContent() {
  const ta = getTextarea()
  if (!ta || !ta.value) return
  navigator.clipboard.writeText(ta.value)
    .then(() => showNotification('json', '已复制到剪贴板', 'success'))
    .catch(() => showNotification('json', '复制失败', 'error'))
}

onMounted(() => {
  nextTick(() => {
    refreshEditor()
  })
})

onUnmounted(() => {
  foldedRanges.clear()
  clearHoverTimer()
})
</script>

<style scoped>
.json-panel {
  display: flex !important;
  flex-direction: column;
  height: 100%;
  gap: 0;
}

.json-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 8px 12px;
  background: var(--tb-bg);
  border-bottom: 1px solid var(--tb-border);
  flex-shrink: 0;
  flex-wrap: wrap;
  gap: 6px;
}

.toolbar-left {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 4px;
}

.toolbar-right {
  display: flex;
  align-items: center;
}

.json-toolbar button {
  padding: 4px 10px;
  border: 1px solid var(--tb-btn-border);
  background: var(--tb-btn-bg);
  cursor: pointer;
  font-size: 12px;
  border-radius: 3px;
  color: var(--tb-btn-color);
  white-space: nowrap;
  transition: all 0.15s;
}

.json-toolbar button:hover {
  background: var(--tb-btn-hover);
  border-color: var(--tb-btn-hover-border);
  color: var(--tb-btn-hover-color);
}

.json-toolbar button.primary {
  background: #4CAF50;
  color: #fff;
  border-color: #4CAF50;
}

.json-toolbar button.primary:hover {
  background: #45a049;
  border-color: #45a049;
  color: #fff;
}

.toolbar-sep {
  width: 1px;
  height: 20px;
  background: var(--tb-sep);
  margin: 0 4px;
  flex-shrink: 0;
}

.json-editor-wrapper {
  flex: 1;
  display: flex;
  min-height: 0;
  overflow: hidden;
  position: relative;
}

.editor-gutter {
  flex-shrink: 0;
  overflow: hidden;
  user-select: none;
  padding-top: 8px;
  background: var(--gutter-bg);
  border-right: 1px solid var(--gutter-border);
  min-width: 48px;
}

.gutter-line {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  height: 20px;
  line-height: 20px;
  padding-right: 6px;
  position: relative;
  gap: 2px;
  white-space: nowrap;
}

.editor-main {
  flex: 1;
  position: relative;
  overflow: hidden;
}

.editor-highlight {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  margin: 0;
  padding: 8px 12px;
  font-family: 'JetBrains Mono', 'Fira Code', 'Consolas', 'Courier New', monospace;
  font-size: 13px;
  line-height: 20px;
  tab-size: 2;
  white-space: pre-wrap;
  overflow: hidden;
  pointer-events: none;
  color: var(--editor-fg);
  background: var(--editor-bg);
  border: none;
  outline: none;
}

.editor-textarea {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  width: 100%;
  height: 100%;
  margin: 0;
  padding: 8px 12px;
  font-family: 'JetBrains Mono', 'Fira Code', 'Consolas', 'Courier New', monospace;
  font-size: 13px;
  line-height: 20px;
  tab-size: 2;
  resize: none;
  border: none;
  outline: none;
  background: transparent;
  color: transparent;
  caret-color: var(--caret-color);
  overflow: auto;
  white-space: pre-wrap;
  word-wrap: normal;
  z-index: 1;
}

.editor-textarea::selection {
  background: var(--selection-bg);
  color: var(--editor-fg);
}

.editor-textarea::placeholder {
  color: var(--placeholder);
}

.editor-textarea:focus {
  outline: none;
  box-shadow: none;
}

.fold-hover-preview {
  position: absolute;
  z-index: 10;
  max-width: 500px;
  max-height: 300px;
  overflow: auto;
  background: var(--editor-bg);
  border: 1px solid var(--gutter-border);
  border-radius: 4px;
  box-shadow: 0 4px 12px rgba(0,0,0,0.15);
  padding: 8px 12px;
  pointer-events: auto;
}

.fold-hover-content {
  margin: 0;
  font-family: 'JetBrains Mono', 'Fira Code', 'Consolas', 'Courier New', monospace;
  font-size: 12px;
  line-height: 1.5;
  color: var(--editor-fg);
  white-space: pre;
  overflow-x: auto;
}

.json-panel.theme-light {
  --editor-bg: #FFFFFF;              /* 编辑器背景色 (TEXT.BACKGROUND) */
  --editor-fg: #080808;              /* 编辑器前景色 (TEXT.FOREGROUND) */
  --caret-color: #000000;            /* 光标颜色 */
  --caret-row-bg: #F5F8FE;           /* 光标行背景色 (CARET_ROW_COLOR) */
  --placeholder: #AEB3C2;            /* 占位提示文字颜色 */
  --gutter-bg: #FFFFFF;              /* 行号栏背景色 (GUTTER_BACKGROUND) */
  --gutter-border: #EBECF0;          /* 行号栏边框颜色 */
  --gutter-num: #AEB3C2;             /* 行号数字颜色 (LINE_NUMBERS_COLOR) */
  --gutter-num-active: #767A8A;      /* 光标行行号颜色 (LINE_NUMBER_ON_CARET_ROW_COLOR) */
  --gutter-fold: #AEB3C2;            /* 折叠按钮颜色 */
  --gutter-fold-hover: #080808;      /* 折叠按钮悬停颜色 */
  --gutter-fold-hover-bg: rgba(0,0,0,0.04); /* 折叠按钮悬停背景 */
  --gutter-fold-active: #0033B3;     /* 折叠按钮激活状态颜色 */
  --hl-key: #871094;                 /* 语法高亮-键名颜色 (DEFAULT_INSTANCE_FIELD) */
  --hl-string: #067D17;              /* 语法高亮-字符串颜色 (DEFAULT_STRING) */
  --hl-number: #1750EB;              /* 语法高亮-数字颜色 (DEFAULT_NUMBER) */
  --hl-bool: #0033B3;                /* 语法高亮-布尔/null颜色 (DEFAULT_KEYWORD) */
  --hl-symbol: #080808;              /* 语法高亮-符号颜色 (TEXT.FOREGROUND) */
  --bracket-bg: #93D9D9;             /* 括号配对高亮背景 (MATCHED_BRACE_ATTRIBUTES) */
  --bracket-border: transparent;     /* 括号配对高亮边框 */
  --bracket-range-bg: rgba(147,217,217,0.15); /* 括号区间高亮背景 */
  --fold-ellipsis: #414D41;          /* 折叠省略号颜色 (FOLDED_TEXT_ATTRIBUTES.FOREGROUND) */
  --fold-ellipsis-hover: #080808;    /* 折叠省略号悬停颜色 */
  --fold-bg: #E9F5E6;                /* 折叠区域背景色 (FOLDED_TEXT_ATTRIBUTES.BACKGROUND) */
  --selection-bg: #A6D2FF;           /* 选中文本背景色 (SELECTION_BACKGROUND) */
  --tb-bg: #F5F5F5;                  /* 工具栏背景色 */
  --tb-border: #E0E0E0;              /* 工具栏边框颜色 */
  --tb-btn-bg: #FFFFFF;              /* 工具栏按钮背景 */
  --tb-btn-color: #080808;           /* 工具栏按钮文字颜色 */
  --tb-btn-border: #DDDDDD;          /* 工具栏按钮边框 */
  --tb-btn-hover: #F0F0F0;           /* 工具栏按钮悬停背景 */
  --tb-btn-hover-color: #0033B3;     /* 工具栏按钮悬停文字 */
  --tb-btn-hover-border: #0033B3;    /* 工具栏按钮悬停边框 */
  --tb-sep: #DDDDDD;                 /* 工具栏分隔线颜色 */
}

.json-panel.theme-darcula {
  --editor-bg: #2B2B2B;              /* 编辑器背景色 */
  --editor-fg: #A9B7C6;              /* 编辑器前景色（普通文本）*/
  --caret-color: #BBBBBB;            /* 光标颜色 */
  --caret-row-bg: #323232;           /* 光标行背景色 */
  --placeholder: #606366;            /* 占位提示文字颜色 */
  --gutter-bg: #313335;              /* 行号栏背景色 */
  --gutter-border: #3C3F41;          /* 行号栏边框颜色 */
  --gutter-num: #8C8E92;             /* 行号数字颜色 */
  --gutter-num-active: #A9B7C6;      /* 光标行行号颜色 */
  --gutter-fold: #8C8E92;            /* 折叠按钮颜色 */
  --gutter-fold-hover: #BBBBBB;      /* 折叠按钮悬停颜色 */
  --gutter-fold-hover-bg: rgba(255,255,255,0.08); /* 折叠按钮悬停背景 */
  --gutter-fold-active: #6897BB;     /* 折叠按钮激活状态颜色 */
  --hl-key: #A9B7C6;                 /* 语法高亮-键名颜色 */
  --hl-string: #6A8759;              /* 语法高亮-字符串颜色 */
  --hl-number: #6897BB;              /* 语法高亮-数字颜色 */
  --hl-bool: #CC7832;                /* 语法高亮-布尔/null颜色 */
  --hl-symbol: #A9B7C6;              /* 语法高亮-符号颜色 */
  --bracket-bg: #3C4145;             /* 括号配对高亮背景 */
  --bracket-border: transparent;     /* 括号配对高亮边框 */
  --bracket-range-bg: rgba(60,65,69,0.4); /* 括号区间高亮背景 */
  --fold-ellipsis: #606366;          /* 折叠省略号颜色 */
  --fold-ellipsis-hover: #A9B7C6;    /* 折叠省略号悬停颜色 */
  --fold-bg: #363636;                /* 折叠区域背景色 */
  --selection-bg: rgba(255,255,255,0.12); /* 选中文本背景色 */
  --tb-bg: #3C3F41;                  /* 工具栏背景色 */
  --tb-border: #4E4E4E;              /* 工具栏边框颜色 */
  --tb-btn-bg: #4E4E4E;              /* 工具栏按钮背景 */
  --tb-btn-color: #BBBBBB;           /* 工具栏按钮文字颜色 */
  --tb-btn-border: #555555;          /* 工具栏按钮边框 */
  --tb-btn-hover: #5A5A5A;           /* 工具栏按钮悬停背景 */
  --tb-btn-hover-color: #FFFFFF;      /* 工具栏按钮悬停文字 */
  --tb-btn-hover-border: #6897BB;     /* 工具栏按钮悬停边框 */
  --tb-sep: #555555;                 /* 工具栏分隔线颜色 */
}

.json-panel.theme-dark {
  --editor-bg: #1E1F22;              /* 编辑器背景色 (TEXT.BACKGROUND) */
  --editor-fg: #BCBEC4;              /* 编辑器前景色 (TEXT.FOREGROUND) */
  --caret-color: #CED0D6;            /* 光标颜色 (CARET_COLOR) */
  --caret-row-bg: #26282E;           /* 光标行背景色 (CARET_ROW_COLOR) */
  --placeholder: #4B5059;            /* 占位提示文字颜色 */
  --gutter-bg: #1E1F22;              /* 行号栏背景色 */
  --gutter-border: #2B2D30;          /* 行号栏边框颜色 */
  --gutter-num: #7A7D85;             /* 行号数字颜色 (LINE_NUMBERS_COLOR) */
  --gutter-num-active: #A1A3AB;      /* 光标行行号颜色 (LINE_NUMBER_ON_CARET_ROW_COLOR) */
  --gutter-fold: #7A7D85;            /* 折叠按钮颜色 */
  --gutter-fold-hover: #BCBEC4;      /* 折叠按钮悬停颜色 */
  --gutter-fold-hover-bg: rgba(255,255,255,0.08); /* 折叠按钮悬停背景 */
  --gutter-fold-active: #2AACB8;     /* 折叠按钮激活状态颜色 */
  --hl-key: #C77DBB;                 /* 语法高亮-键名颜色 (DEFAULT_INSTANCE_FIELD) */
  --hl-string: #6AAB73;              /* 语法高亮-字符串颜色 (DEFAULT_STRING) */
  --hl-number: #2AACB8;              /* 语法高亮-数字颜色 (DEFAULT_NUMBER) */
  --hl-bool: #CF8E6D;                /* 语法高亮-布尔/null颜色 (DEFAULT_KEYWORD) */
  --hl-symbol: #BCBEC4;              /* 语法高亮-符号颜色 (DEFAULT_BRACES) */
  --bracket-bg: #43454A;             /* 括号配对高亮背景 (MATCHED_BRACE_ATTRIBUTES) */
  --bracket-border: transparent;     /* 括号配对高亮边框 */
  --bracket-range-bg: rgba(67,69,74,0.4); /* 括号区间高亮背景 */
  --fold-ellipsis: #868991;          /* 折叠省略号颜色 (FOLDED_TEXT_ATTRIBUTES.FOREGROUND) */
  --fold-ellipsis-hover: #BCBEC4;    /* 折叠省略号悬停颜色 */
  --fold-bg: #393B40;                /* 折叠区域背景色 (FOLDED_TEXT_ATTRIBUTES.BACKGROUND) */
  --selection-bg: rgba(255,255,255,0.10); /* 选中文本背景色 */
  --tb-bg: #2B2D30;                  /* 工具栏背景色 */
  --tb-border: #393B40;              /* 工具栏边框颜色 */
  --tb-btn-bg: #393B40;              /* 工具栏按钮背景 */
  --tb-btn-color: #BCBEC4;           /* 工具栏按钮文字颜色 */
  --tb-btn-border: #43454A;          /* 工具栏按钮边框 */
  --tb-btn-hover: #43454A;           /* 工具栏按钮悬停背景 */
  --tb-btn-hover-color: #FFFFFF;      /* 工具栏按钮悬停文字 */
  --tb-btn-hover-border: #2AACB8;    /* 工具栏按钮悬停边框 */
  --tb-sep: #393B40;                 /* 工具栏分隔线颜色 */
}

.json-panel.theme-darcula .editor-gutter,
.json-panel.theme-dark .editor-gutter,
.json-panel.theme-light .editor-gutter {
  background: var(--gutter-bg);
  border-right-color: var(--gutter-border);
}
</style>

<style>
.json-panel .editor-highlight .editor-line {
  display: block;
  min-height: 20px;
  white-space: pre;
}

.json-panel .editor-highlight .hl-key { color: var(--hl-key); }
.json-panel .editor-highlight .hl-string { color: var(--hl-string); }
.json-panel .editor-highlight .hl-number { color: var(--hl-number); }
.json-panel .editor-highlight .hl-bool { color: var(--hl-bool); }
.json-panel .editor-highlight .hl-symbol { color: var(--hl-symbol); }

.json-panel .editor-highlight .bracket-highlight {
  background: var(--bracket-bg);
  border: 1px solid var(--bracket-border);
  border-radius: 2px;
  padding: 0 1px;
  margin: 0 -1px;
  font-weight: bold;
}

.json-panel .editor-highlight .bracket-range-highlight {
  background: var(--bracket-range-bg);
}

.json-panel .editor-highlight .fold-ellipsis {
  cursor: pointer;
  color: var(--fold-ellipsis);
  font-weight: bold;
  user-select: none;
  pointer-events: auto;
  position: relative;
  z-index: 2;
  background: var(--fold-bg);
  border-radius: 2px;
  padding: 0 4px;
}

.json-panel .editor-highlight .fold-ellipsis:hover {
  color: var(--fold-ellipsis-hover);
}

.json-panel .line-folded .hl-key,
.json-panel .line-folded .hl-string,
.json-panel .line-folded .hl-number,
.json-panel .line-folded .hl-bool {
  opacity: 0.7;
}

.json-panel .gutter-line.caret-row .gutter-num {
  color: var(--gutter-num-active);
}

.json-panel .gutter-num {
  display: block;
  text-align: right;
  font-family: 'JetBrains Mono', 'Fira Code', 'Consolas', 'Courier New', monospace;
  font-size: 12px;
  color: var(--gutter-num);
  cursor: default;
  flex-shrink: 0;
}

.json-panel .gutter-fold {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 14px;
  height: 14px;
  font-size: 10px;
  cursor: pointer;
  color: var(--gutter-fold);
  border-radius: 2px;
  flex-shrink: 0;
}

.json-panel .gutter-fold:hover {
  color: var(--gutter-fold-hover);
  background: var(--gutter-fold-hover-bg);
}

.json-panel .gutter-fold.expanded {
  color: var(--gutter-fold-active);
}

.json-panel .fold-hover-content .editor-line {
  display: block;
  min-height: 18px;
  white-space: pre;
}

.json-panel .fold-hover-content .hl-key { color: var(--hl-key); }
.json-panel .fold-hover-content .hl-string { color: var(--hl-string); }
.json-panel .fold-hover-content .hl-number { color: var(--hl-number); }
.json-panel .fold-hover-content .hl-bool { color: var(--hl-bool); }
.json-panel .fold-hover-content .hl-symbol { color: var(--hl-symbol); }
</style>
