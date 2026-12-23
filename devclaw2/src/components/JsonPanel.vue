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
        <span class="toolbar-sep"></span>
        <button :class="{ primary: !diffMode }" @click="enterDiffMode">对比</button>
      </div>
    </div>
    <div v-if="!diffMode" class="json-editor-wrapper">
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
        <div v-if="searchBar.visible" class="search-replace-bar">
          <div class="search-row">
            <div class="search-input-wrap">
              <input
                ref="searchInputRef"
                v-model="searchBar.query"
                type="text"
                class="search-input"
                placeholder="搜索"
                spellcheck="false"
                @input="onSearchInput"
                @keydown="onSearchKeydown"
              />
              <span class="search-count" :class="{ 'no-result': searchBar.total === 0 && searchBar.query !== '' }">
                {{ searchBar.query === '' ? '' : (searchBar.total === 0 ? '0/0' : (searchBar.currentIndex + 1) + '/' + searchBar.total) }}
              </span>
            </div>
            <div class="search-options">
              <button class="search-opt" :class="{ active: searchBar.caseSensitive }" title="区分大小写 (Alt+C)" @click="toggleSearchOption('caseSensitive')">Aa</button>
              <button class="search-opt" :class="{ active: searchBar.wholeWord }" title="全词匹配 (Alt+W)" @click="toggleSearchOption('wholeWord')">ab</button>
              <button class="search-opt regex-opt" :class="{ active: searchBar.regex }" title="正则匹配 (Alt+R)" @click="toggleSearchOption('regex')">.*</button>
            </div>
            <div class="search-nav">
              <button class="search-nav-btn" title="上一个 (Shift+F3 / ↑)" :disabled="searchBar.total === 0" @click="findPrev">▲</button>
              <button class="search-nav-btn" title="下一个 (F3 / Enter)" :disabled="searchBar.total === 0" @click="findNext">▼</button>
            </div>
            <button class="search-toggle-replace" :class="{ active: searchBar.replaceMode }" title="切换替换模式" @click="toggleReplaceMode">⇄</button>
            <button class="search-close" title="关闭 (Esc)" @click="closeSearchBar">✕</button>
          </div>
          <div v-if="searchBar.replaceMode" class="replace-row">
            <div class="replace-input-wrap">
              <input
                ref="replaceInputRef"
                v-model="searchBar.replace"
                type="text"
                class="replace-input"
                placeholder="替换为"
                spellcheck="false"
                @keydown="onReplaceKeydown"
              />
            </div>
            <div class="replace-actions">
              <button class="replace-btn" title="替换当前 (Ctrl+Shift+R)" :disabled="searchBar.total === 0" @click="replaceCurrent">替换</button>
              <button class="replace-btn replace-all-btn" title="全部替换 (Ctrl+Shift+A)" :disabled="searchBar.total === 0" @click="replaceAll">全部替换</button>
            </div>
          </div>
        </div>
      </div>
    </div>
    <div v-if="diffMode" class="json-diff-wrapper" :class="'layout-' + diffLayout">
      <div class="diff-toolbar">
        <div class="diff-toolbar-left">
          <span class="diff-label">JSON 对比</span>
          <button class="diff-tool-btn" :class="{ active: diffLayout === 'horizontal' }" title="左右分屏" @click="setDiffLayout('horizontal')">左右</button>
          <button class="diff-tool-btn" :class="{ active: diffLayout === 'vertical' }" title="上下分屏" @click="setDiffLayout('vertical')">上下</button>
          <span class="diff-toolbar-sep"></span>
          <button class="diff-tool-btn" :class="{ active: diffShowUnchanged }" title="显示未变化节点" @click="diffShowUnchanged = !diffShowUnchanged; rebuildDiffLines()">显示相同</button>
          <button class="diff-tool-btn" title="仅显示差异" @click="diffShowUnchanged = false; rebuildDiffLines()">仅差异</button>
          <span class="diff-toolbar-sep"></span>
          <button class="diff-tool-btn" title="上一个差异" :disabled="diffNavList.length === 0" @click="navDiff(-1)">▲</button>
          <span class="diff-nav-count">{{ diffNavList.length === 0 ? '0/0' : (diffNavIndex + 1) + '/' + diffNavList.length }}</span>
          <button class="diff-tool-btn" title="下一个差异" :disabled="diffNavList.length === 0" @click="navDiff(1)">▼</button>
        </div>
        <div class="diff-toolbar-right">
          <span v-if="diffStats.total > 0" class="diff-stats">
            <span class="stat-added" :title="'新增 ' + diffStats.added">+{{ diffStats.added }}</span>
            <span class="stat-removed" :title="'删除 ' + diffStats.removed">-{{ diffStats.removed }}</span>
            <span class="stat-modified" :title="'修改 ' + diffStats.modified">~{{ diffStats.modified }}</span>
            <span class="stat-type-changed" :title="'类型变化 ' + diffStats.typeChanged">⇄{{ diffStats.typeChanged }}</span>
          </span>
          <button class="diff-tool-btn" @click="runDiff">对比</button>
          <button class="diff-tool-btn" @click="copyDiffLeft">复制左</button>
          <button class="diff-tool-btn" @click="copyDiffRight">复制右</button>
          <button class="diff-tool-btn diff-close-btn" @click="exitDiffMode">退出对比</button>
        </div>
      </div>
      <div v-if="diffError" class="diff-error-bar">{{ diffError }}</div>
      <div class="diff-content" :class="'layout-' + diffLayout">
        <div class="diff-pane diff-pane-left">
          <div class="diff-pane-header">左侧 (原 JSON)</div>
          <div class="diff-editor-wrapper">
            <div class="editor-gutter diff-gutter" ref="diffLeftGutterRef"></div>
            <div class="editor-main">
              <div class="editor-highlight diff-highlight" ref="diffLeftHighlightRef"></div>
              <textarea
                ref="diffLeftTextareaRef"
                class="editor-textarea diff-textarea"
                spellcheck="false"
                autocorrect="off"
                autocapitalize="off"
                placeholder="左侧 JSON"
                @input="onDiffLeftInput"
                @scroll="onDiffLeftScroll"
              ></textarea>
            </div>
          </div>
        </div>
        <div class="diff-pane diff-pane-right">
          <div class="diff-pane-header">右侧 (新 JSON)</div>
          <div class="diff-editor-wrapper">
            <div class="editor-gutter diff-gutter" ref="diffRightGutterRef"></div>
            <div class="editor-main">
              <div class="editor-highlight diff-highlight" ref="diffRightHighlightRef"></div>
              <textarea
                ref="diffRightTextareaRef"
                class="editor-textarea diff-textarea"
                spellcheck="false"
                autocorrect="off"
                autocapitalize="off"
                placeholder="右侧 JSON"
                @input="onDiffRightInput"
                @scroll="onDiffRightScroll"
              ></textarea>
            </div>
          </div>
        </div>
      </div>
    </div>
    <NotificationArea panel-id="json" />
  </div>
</template>

<script setup>
import { ref, reactive, inject, computed, onMounted, onUnmounted, nextTick, watch } from 'vue'
import { handleJsonAction, diffJson, countDiffs } from '@/utils'
import { useUtools, copyTextToClipboard, pendingText } from '@/composables'
import NotificationArea from './NotificationArea.vue'

const { dbGet, dbPut, dbRemove } = useUtools()

const { recordUsage } = inject('toolUsage')
const { showNotification } = inject('notification')
const settings = inject('settings')

const textareaRef = ref(null)
const gutterRef = ref(null)
const highlightRef = ref(null)
const searchInputRef = ref(null)
const replaceInputRef = ref(null)

const currentTheme = computed(() => settings?.jsonTheme || 'light')
const editorText = ref('')

// 搜索替换状态
const searchBar = reactive({
  visible: false,
  replaceMode: false,
  query: '',
  replace: '',
  caseSensitive: false,
  wholeWord: false,
  regex: false,
  matches: [],
  currentIndex: 0,
  total: 0
})

// 上一次正则错误信息（避免反复弹通知）
let lastRegexErrorMsg = ''
// 记录上一次当前匹配的起始位置，用于查询变化时定位最近匹配
let lastMatchPos = 0

// ============ JSON 对比模式状态 ============
const diffMode = ref(false)
// 布局方向：'horizontal'（左右分屏） | 'vertical'（上下分屏）
const diffLayout = ref('horizontal')
// 左侧 JSON 文本（原编辑器文本自动作为左侧）
const diffLeftText = ref('')
// 右侧 JSON 文本
const diffRightText = ref('')
// 对比结果差异树
const diffResult = ref(null)
// 对比统计
const diffStats = ref({ added: 0, removed: 0, modified: 0, typeChanged: 0, total: 0 })
// 对比错误信息
const diffError = ref('')
// 对比视图的行对齐数据（用于渲染左右两列）
const diffLines = ref([])
// 是否显示未变化节点
const diffShowUnchanged = ref(true)
// 当前选中的差异节点索引（用于导航）
const diffNavList = ref([])
const diffNavIndex = ref(-1)

const diffLeftTextareaRef = ref(null)
const diffRightTextareaRef = ref(null)
const diffLeftHighlightRef = ref(null)
const diffRightHighlightRef = ref(null)
const diffLeftGutterRef = ref(null)
const diffRightGutterRef = ref(null)

const HOVER_DELAY_KEY = 'devClawJsonEditorHoverDelay'
const HOVER_DELAY_LEGACY_KEY = 'jsonEditorHoverDelay'
const hoverDelay = ref(400)
const savedHoverDelay = dbGet(HOVER_DELAY_KEY)
const legacyHoverDelay = dbGet(HOVER_DELAY_LEGACY_KEY)
if (typeof savedHoverDelay === 'number' && savedHoverDelay > 0) {
  hoverDelay.value = savedHoverDelay
} else if (typeof legacyHoverDelay === 'number' && legacyHoverDelay > 0) {
  hoverDelay.value = legacyHoverDelay
  dbPut(HOVER_DELAY_KEY, legacyHoverDelay)
  dbRemove(HOVER_DELAY_LEGACY_KEY)
}

function saveHoverDelay() {
  dbPut(HOVER_DELAY_KEY, hoverDelay.value)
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
  if (searchBar.visible) {
    findAllMatches()
    applySearchHighlights()
  }
}

function onScroll() {
  const ta = getTextarea()
  const hl = highlightRef.value
  const gutter = gutterRef.value
  if (ta && hl) hl.scrollTop = ta.scrollTop
  if (ta && gutter) gutter.scrollTop = ta.scrollTop
}

function onKeydown(e) {
  // Ctrl+F 打开搜索栏
  if (e.ctrlKey && !e.shiftKey && !e.altKey && (e.key === 'f' || e.key === 'F')) {
    e.preventDefault()
    openSearchBar(false)
    return
  }
  // Ctrl+R 打开替换栏（Ctrl+R 默认浏览器刷新，这里拦截）
  if (e.ctrlKey && !e.altKey && (e.key === 'r' || e.key === 'R')) {
    e.preventDefault()
    if (!searchBar.visible) {
      openSearchBar(true)
    } else if (!searchBar.replaceMode) {
      searchBar.replaceMode = true
      nextTick(() => {
        if (replaceInputRef.value) replaceInputRef.value.focus()
      })
    } else {
      replaceCurrent()
    }
    return
  }
  // Ctrl+H 打开替换栏（IDEA 习惯）
  if (e.ctrlKey && !e.shiftKey && !e.altKey && (e.key === 'h' || e.key === 'H')) {
    e.preventDefault()
    openSearchBar(true)
    return
  }
  // Ctrl+Shift+A 全部替换
  if (e.ctrlKey && e.shiftKey && !e.altKey && (e.key === 'a' || e.key === 'A')) {
    if (searchBar.visible) {
      e.preventDefault()
      replaceAll()
      return
    }
  }
  // F3 / Shift+F3 查找下一个 / 上一个
  if (e.key === 'F3') {
    if (searchBar.visible) {
      e.preventDefault()
      if (e.shiftKey) findPrev()
      else findNext()
      return
    }
  }
  if (e.key === 'Escape' && searchBar.visible) {
    e.preventDefault()
    closeSearchBar()
    return
  }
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
    if (searchBar.visible) {
      findAllMatches()
      applySearchHighlights()
    }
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
  if (searchBar.visible) {
    applySearchHighlights()
  }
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

// ============ 搜索替换功能 ============

function buildSearchRegex() {
  const q = searchBar.query
  if (q === '') return null
  let pattern
  if (searchBar.regex) {
    pattern = q
  } else if (searchBar.wholeWord) {
    pattern = q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    pattern = '\\b' + pattern + '\\b'
  } else {
    pattern = q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  }
  const flags = searchBar.caseSensitive ? 'g' : 'gi'
  try {
    const re = new RegExp(pattern, flags)
    lastRegexErrorMsg = ''
    return re
  } catch (e) {
    if (lastRegexErrorMsg !== e.message) {
      lastRegexErrorMsg = e.message
      showNotification('json', '正则表达式错误: ' + e.message, 'error')
    }
    return null
  }
}

function findAllMatches() {
  const ta = getTextarea()
  if (!ta || searchBar.query === '') {
    searchBar.matches = []
    searchBar.total = 0
    searchBar.currentIndex = 0
    return
  }
  const text = ta.value
  const re = buildSearchRegex()
  if (!re) {
    searchBar.matches = []
    searchBar.total = 0
    searchBar.currentIndex = 0
    return
  }
  const matches = []
  let m
  const maxIterations = 100000
  let iter = 0
  while ((m = re.exec(text)) !== null) {
    iter++
    if (iter > maxIterations) break
    if (m[0].length === 0) {
      re.lastIndex++
      continue
    }
    matches.push({ start: m.index, end: m.index + m[0].length, text: m[0] })
    if (re.lastIndex === m.index) re.lastIndex++
  }
  searchBar.matches = matches
  searchBar.total = matches.length
  // 注意：不在此处重置 currentIndex，由调用方根据 findMatchIndexByLastPos 决定
}

function findNearestMatchIndex(pos) {
  if (searchBar.matches.length === 0) return -1
  // 找到第一个 start >= pos 的匹配项的前一个；如果当前光标在某匹配中，视为当前匹配
  for (let i = 0; i < searchBar.matches.length; i++) {
    const m = searchBar.matches[i]
    if (pos < m.end) {
      if (pos >= m.start) return i
      return i > 0 ? i - 1 : 0
    }
  }
  return searchBar.matches.length - 1
}

// 查询条件变化后，基于上一次当前匹配的起始位置定位最近匹配
// 规则：找到第一个 start >= lastMatchPos 的匹配，若没有则取最后一个
function findMatchIndexByLastPos() {
  if (searchBar.matches.length === 0) return -1
  for (let i = 0; i < searchBar.matches.length; i++) {
    if (searchBar.matches[i].start >= lastMatchPos) return i
  }
  return searchBar.matches.length - 1
}

function selectMatch(index, scrollIntoView = true, focusTextarea = false) {
  const ta = getTextarea()
  if (!ta) return
  if (searchBar.matches.length === 0) {
    searchBar.currentIndex = 0
    return
  }
  let idx = index
  if (idx >= searchBar.matches.length) idx = 0
  if (idx < 0) idx = searchBar.matches.length - 1
  searchBar.currentIndex = idx
  const m = searchBar.matches[idx]
  if (!m) return

  // 记录当前匹配的起始位置，供查询变化时定位使用
  lastMatchPos = m.start

  if (focusTextarea) {
    ta.focus()
  }
  try {
    ta.setSelectionRange(m.start, m.end)
  } catch (e) {}
  if (scrollIntoView) {
    scrollToCaret(m.start)
  }
  applySearchHighlights()
}

function scrollToCaret(pos) {
  const ta = getTextarea()
  if (!ta) return
  const text = ta.value
  const before = text.substring(0, pos)
  const lines = before.split('\n')
  const lineIndex = lines.length - 1
  const lineHeight = 20
  const padding = 8
  const targetTop = lineIndex * lineHeight + padding - ta.clientHeight / 3
  ta.scrollTop = Math.max(0, targetTop)
  const lineText = lines[lineIndex]
  const charWidth = 7.8
  const targetLeft = Math.max(0, lineText.length * charWidth - ta.clientWidth / 3)
  ta.scrollLeft = targetLeft
  onScroll()
}

function findNext() {
  if (searchBar.matches.length === 0) return
  const ta = getTextarea()
  const pos = ta ? ta.selectionEnd : 0
  let nextIdx = searchBar.currentIndex
  // 若当前光标在当前匹配之后，则从光标位置找最近匹配
  const nearest = findNearestMatchIndex(pos)
  if (nearest !== -1 && searchBar.matches[nearest] && pos >= searchBar.matches[nearest].start) {
    // 若光标正好在当前匹配末尾，则跳到下一个
    if (searchBar.matches[searchBar.currentIndex] && pos === searchBar.matches[searchBar.currentIndex].end) {
      nextIdx = (searchBar.currentIndex + 1) % searchBar.matches.length
    } else if (searchBar.matches[nearest] && pos === searchBar.matches[nearest].end) {
      nextIdx = (nearest + 1) % searchBar.matches.length
    } else {
      nextIdx = nearest
    }
  } else {
    nextIdx = (searchBar.currentIndex + 1) % searchBar.matches.length
  }
  selectMatch(nextIdx, true, true)
}

function findPrev() {
  if (searchBar.matches.length === 0) return
  const ta = getTextarea()
  const pos = ta ? ta.selectionStart : 0
  let prevIdx = searchBar.currentIndex
  const nearest = findNearestMatchIndex(pos)
  if (nearest !== -1 && searchBar.matches[nearest] && pos <= searchBar.matches[nearest].start) {
    prevIdx = (nearest - 1 + searchBar.matches.length) % searchBar.matches.length
  } else if (nearest !== -1 && searchBar.matches[nearest] && pos < searchBar.matches[nearest].end) {
    prevIdx = nearest
  } else {
    prevIdx = (searchBar.currentIndex - 1 + searchBar.matches.length) % searchBar.matches.length
  }
  selectMatch(prevIdx, true, true)
}

function applySearchHighlights() {
  const hl = highlightRef.value
  if (!hl) return

  // 清除旧的搜索高亮：把所有 search-match / search-match-current span 解包
  hl.querySelectorAll('.search-match, .search-match-current').forEach(el => {
    const parent = el.parentNode
    if (!parent) return
    while (el.firstChild) {
      parent.insertBefore(el.firstChild, el)
    }
    parent.removeChild(el)
    parent.normalize()
  })

  if (searchBar.matches.length === 0) return

  const lineEls = hl.querySelectorAll('.editor-line')
  if (lineEls.length === 0) return

  const ta = getTextarea()
  if (!ta) return
  const text = ta.value

  // 计算每行的起始全局位置：lineOffsets[i] 是第 i 行第一个字符的全局偏移
  const lineOffsets = [0]
  for (let i = 0; i < text.length; i++) {
    if (text[i] === '\n') lineOffsets.push(i + 1)
  }

  // 按行号分组匹配项
  const matchesByLine = new Map()
  for (let i = 0; i < searchBar.matches.length; i++) {
    const m = searchBar.matches[i]
    // 找到该匹配起始位置所在的行
    // 使用二分查找确定行号
    let lo = 0, hi = lineOffsets.length - 1, lineIdx = 0
    while (lo <= hi) {
      const mid = (lo + hi) >> 1
      if (lineOffsets[mid] <= m.start) {
        lineIdx = mid
        lo = mid + 1
      } else {
        hi = mid - 1
      }
    }
    if (!matchesByLine.has(lineIdx)) matchesByLine.set(lineIdx, [])
    matchesByLine.get(lineIdx).push({ match: m, index: i })
  }

  // 对每个受影响的行，重新生成其 innerHTML，注入搜索高亮
  for (const [lineIdx, list] of matchesByLine) {
    const lineEl = lineEls[lineIdx]
    if (!lineEl) continue
    const lineStart = lineOffsets[lineIdx]
    // 对该行的所有匹配按起始位置升序排序
    list.sort((a, b) => a.match.start - b.match.start)
    highlightMatchesInLine(lineEl, lineStart, list)
  }
}

// 在一行内注入搜索高亮。
// highlightJSON 输出结构：<span class="editor-line"><span class="hl-xxx">token</span>...</span>
// 行内可能包含：hl-* span（token）、裸文本节点（空格等）、fold-ellipsis span（折叠占位符）
// 我们需要遍历所有子节点（包括裸文本），计算字符偏移，匹配区间跨多个节点时分别注入。
function highlightMatchesInLine(lineEl, lineStart, list) {
  // 收集行内所有直接子节点（包括文本节点）
  // 排除 search-match、search-match-current、bracket-highlight（这些是临时注入的，需要被覆盖）
  // fold-ellipsis 是折叠占位符，不参与字符偏移计算（它显示的是摘要文本，不是原文）
  const childNodes = []
  let foldEllipsisOffset = -1
  let charOffset = 0
  for (const node of lineEl.childNodes) {
    if (node.nodeType === Node.TEXT_NODE) {
      const t = node.textContent || ''
      childNodes.push({ node, type: 'text', start: charOffset, end: charOffset + t.length, text: t, class: '' })
      charOffset += t.length
    } else if (node.nodeType === Node.ELEMENT_NODE && node.tagName === 'SPAN') {
      const cls = node.getAttribute('class') || ''
      // 跳过已有的 search-match（清除时已解包，但保险起见过滤）
      if (cls.includes('search-match')) continue
      if (cls.includes('bracket-highlight')) continue
      if (cls.includes('fold-ellipsis')) {
        // 折叠占位符，记录其位置但不参与匹配（其文本是摘要，不是原文）
        foldEllipsisOffset = charOffset
        continue
      }
      const t = node.textContent || ''
      childNodes.push({ node, type: 'span', start: charOffset, end: charOffset + t.length, text: t, class: cls })
      charOffset += t.length
    }
  }

  if (childNodes.length === 0) return

  // 从后向前处理匹配
  for (let i = list.length - 1; i >= 0; i--) {
    const item = list[i]
    const m = item.match
    const rangeStart = m.start - lineStart
    const rangeEnd = m.end - lineStart
    const cls = item.index === searchBar.currentIndex ? 'search-match-current' : 'search-match'
    wrapRangeInNodes(childNodes, rangeStart, rangeEnd, cls)
  }
}

// 在与 [rangeStart, rangeEnd) 相交的每个节点内部，把被覆盖部分用 <span class="cls"> 包裹。
// span 节点：直接修改 innerHTML。
// 文本节点：用 DocumentFragment 替换，保留前/后文本。
function wrapRangeInNodes(nodeInfo, rangeStart, rangeEnd, cls) {
  for (const info of nodeInfo) {
    if (info.end <= rangeStart || info.start >= rangeEnd) continue
    const localStart = Math.max(0, rangeStart - info.start)
    const localEnd = Math.min(info.text.length, rangeEnd - info.start)
    if (localEnd <= localStart) continue
    const before = info.text.substring(0, localStart)
    const matched = info.text.substring(localStart, localEnd)
    const after = info.text.substring(localEnd)

    if (info.type === 'span') {
      const span = info.node
      span.innerHTML = htmlEncode(before)
        + '<span class="' + cls + '">' + htmlEncode(matched) + '</span>'
        + htmlEncode(after)
      span.setAttribute('class', info.class)
    } else {
      // 文本节点：构建 HTML 片段替换原节点
      const html = htmlEncode(before)
        + '<span class="' + cls + '">' + htmlEncode(matched) + '</span>'
        + htmlEncode(after)
      const tpl = document.createElement('template')
      tpl.innerHTML = html
      const frag = tpl.content
      const parent = info.node.parentNode
      if (!parent) continue
      parent.replaceChild(frag, info.node)
    }
  }
}

function openSearchBar(replaceMode = false) {
  if (searchBar.visible) {
    if (replaceMode && !searchBar.replaceMode) {
      searchBar.replaceMode = true
      nextTick(() => {
        if (replaceInputRef.value) replaceInputRef.value.focus()
      })
    } else {
      nextTick(() => {
        if (searchInputRef.value) {
          searchInputRef.value.focus()
          searchInputRef.value.select()
        }
      })
    }
    return
  }
  searchBar.visible = true
  searchBar.replaceMode = replaceMode
  const ta = getTextarea()
  if (ta) {
    const sel = ta.value.substring(ta.selectionStart, ta.selectionEnd)
    if (sel && sel.indexOf('\n') === -1 && sel.length < 200) {
      searchBar.query = sel
    }
    // 初始化 lastMatchPos 为当前 textarea 光标位置
    lastMatchPos = ta.selectionStart
  }
  // 先计算匹配，但暂不聚焦 textarea
  findAllMatches()
  if (searchBar.matches.length > 0) {
    const nearest = findMatchIndexByLastPos()
    if (nearest !== -1) {
      selectMatch(nearest, true, false)
    }
  }
  applySearchHighlights()
  // 在最后聚焦搜索输入框
  nextTick(() => {
    if (searchInputRef.value) {
      searchInputRef.value.focus()
      searchInputRef.value.select()
    }
  })
}

function closeSearchBar() {
  searchBar.visible = false
  searchBar.replaceMode = false
  searchBar.matches = []
  searchBar.total = 0
  searchBar.currentIndex = 0
  lastRegexErrorMsg = ''
  lastMatchPos = 0
  const hl = highlightRef.value
  if (hl) {
    hl.querySelectorAll('.search-match').forEach(el => {
      const parent = el.parentElement
      if (parent) {
        parent.replaceChild(document.createTextNode(el.textContent || ''), el)
        parent.normalize()
      }
    })
    hl.querySelectorAll('.search-match-current').forEach(el => {
      const parent = el.parentElement
      if (parent) {
        parent.replaceChild(document.createTextNode(el.textContent || ''), el)
        parent.normalize()
      }
    })
  }
  const ta = getTextarea()
  if (ta) ta.focus()
}

function toggleReplaceMode() {
  searchBar.replaceMode = !searchBar.replaceMode
  nextTick(() => {
    if (searchBar.replaceMode && replaceInputRef.value) {
      replaceInputRef.value.focus()
    } else if (!searchBar.replaceMode && searchInputRef.value) {
      searchInputRef.value.focus()
    }
  })
}

function toggleSearchOption(opt) {
  searchBar[opt] = !searchBar[opt]
  findAllMatches()
  if (searchBar.matches.length > 0) {
    const idx = findMatchIndexByLastPos()
    if (idx !== -1) {
      selectMatch(idx, true, false)
    } else {
      selectMatch(0, true, false)
    }
  } else {
    applySearchHighlights()
  }
  nextTick(() => {
    if (searchInputRef.value) searchInputRef.value.focus()
  })
}

function onSearchInput() {
  findAllMatches()
  if (searchBar.matches.length > 0) {
    const idx = findMatchIndexByLastPos()
    if (idx !== -1) {
      selectMatch(idx, false, false)
    } else {
      selectMatch(0, false, false)
    }
  } else {
    applySearchHighlights()
  }
}

function onSearchKeydown(e) {
  if (e.key === 'Escape') {
    e.preventDefault()
    closeSearchBar()
    return
  }
  if (e.key === 'Enter') {
    e.preventDefault()
    if (e.shiftKey) {
      findPrev()
    } else {
      findNext()
    }
    return
  }
  if (e.key === 'F3') {
    e.preventDefault()
    if (e.shiftKey) findPrev()
    else findNext()
    return
  }
  if (e.altKey && (e.key === 'c' || e.key === 'C')) {
    e.preventDefault()
    toggleSearchOption('caseSensitive')
    return
  }
  if (e.altKey && (e.key === 'w' || e.key === 'W')) {
    e.preventDefault()
    toggleSearchOption('wholeWord')
    return
  }
  if (e.altKey && (e.key === 'r' || e.key === 'R')) {
    e.preventDefault()
    toggleSearchOption('regex')
    return
  }
  if (e.ctrlKey && e.shiftKey && (e.key === 'R' || e.key === 'r')) {
    e.preventDefault()
    if (!searchBar.replaceMode) {
      searchBar.replaceMode = true
      nextTick(() => {
        if (replaceInputRef.value) replaceInputRef.value.focus()
      })
    } else {
      replaceCurrent()
    }
    return
  }
  if (e.ctrlKey && e.shiftKey && (e.key === 'A' || e.key === 'a')) {
    e.preventDefault()
    replaceAll()
    return
  }
}

function onReplaceKeydown(e) {
  if (e.key === 'Escape') {
    e.preventDefault()
    closeSearchBar()
    return
  }
  if (e.key === 'Enter') {
    e.preventDefault()
    if (e.shiftKey) {
      replaceCurrent()
      findPrev()
    } else {
      replaceCurrent()
      findNext()
    }
    return
  }
  if (e.ctrlKey && e.shiftKey && (e.key === 'A' || e.key === 'a')) {
    e.preventDefault()
    replaceAll()
    return
  }
}

function getReplaceText() {
  return searchBar.replace
}

function replaceCurrent() {
  const ta = getTextarea()
  if (!ta || searchBar.matches.length === 0) return
  const m = searchBar.matches[searchBar.currentIndex]
  if (!m) return
  const replaceText = getReplaceText()
  const before = ta.value.substring(0, m.start)
  const after = ta.value.substring(m.end)
  const newText = before + replaceText + after
  ta.value = newText
  editorText.value = newText
  const newEnd = m.start + replaceText.length
  // 更新 lastMatchPos 为替换后的光标位置，使下一次查找定位到下一处
  lastMatchPos = newEnd
  // 更新 matches 列表（替换后重新匹配）
  findAllMatches()
  // 选中下一个匹配
  if (searchBar.matches.length > 0) {
    const nextIdx = findMatchIndexByLastPos()
    if (nextIdx !== -1) {
      selectMatch(nextIdx, true, true)
    } else {
      selectMatch(0, true, true)
    }
  } else {
    applySearchHighlights()
    ta.focus()
    ta.setSelectionRange(newEnd, newEnd)
  }
  showNotification('json', '已替换 1 处', 'success')
}

function replaceAll() {
  const ta = getTextarea()
  if (!ta || searchBar.matches.length === 0) return
  const replaceText = getReplaceText()
  const total = searchBar.matches.length
  // 从后向前替换，避免位置变化
  let newText = ta.value
  const matches = [...searchBar.matches].sort((a, b) => b.start - a.start)
  for (const m of matches) {
    newText = newText.substring(0, m.start) + replaceText + newText.substring(m.end)
  }
  ta.value = newText
  editorText.value = newText
  foldedRanges.clear()
  lastMatchPos = 0
  findAllMatches()
  refreshEditor()
  applySearchHighlights()
  showNotification('json', '已替换 ' + total + ' 处', 'success')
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
  copyTextToClipboard(ta.value)
    .then(() => showNotification('json', '已复制到剪贴板', 'success'))
    .catch(() => showNotification('json', '复制失败', 'error'))
}

// ============ JSON 对比模式方法 ============
function enterDiffMode() {
  // 将当前编辑器文本作为左侧内容
  diffLeftText.value = editorText.value || ''
  diffRightText.value = ''
  diffResult.value = null
  diffStats.value = { added: 0, removed: 0, modified: 0, typeChanged: 0, total: 0 }
  diffError.value = ''
  diffLines.value = []
  diffNavList.value = []
  diffNavIndex.value = -1
  diffMode.value = true
  nextTick(() => {
    if (diffLeftTextareaRef.value) {
      diffLeftTextareaRef.value.value = diffLeftText.value
    }
    if (diffRightTextareaRef.value) {
      diffRightTextareaRef.value.value = diffRightText.value
    }
    refreshDiffPane('left')
    refreshDiffPane('right')
  })
}

function exitDiffMode() {
  diffMode.value = false
  diffResult.value = null
  diffLines.value = []
  diffNavList.value = []
  diffNavIndex.value = -1
  diffError.value = ''
  nextTick(() => {
    if (textareaRef.value) textareaRef.value.focus()
  })
}

function setDiffLayout(layout) {
  if (layout !== 'horizontal' && layout !== 'vertical') return
  diffLayout.value = layout
  // 切换布局后需重新同步滚动
  nextTick(() => {
    syncDiffScroll('left')
    syncDiffScroll('right')
  })
}

function onDiffLeftInput(e) {
  diffLeftText.value = e.target.value
  // 文本变化后清除上一次的对比结果
  diffResult.value = null
  diffStats.value = { added: 0, removed: 0, modified: 0, typeChanged: 0, total: 0 }
  diffLines.value = []
  diffNavList.value = []
  diffNavIndex.value = -1
  refreshDiffPane('left')
}

function onDiffRightInput(e) {
  diffRightText.value = e.target.value
  diffResult.value = null
  diffStats.value = { added: 0, removed: 0, modified: 0, typeChanged: 0, total: 0 }
  diffLines.value = []
  diffNavList.value = []
  diffNavIndex.value = -1
  refreshDiffPane('right')
}

function onDiffLeftScroll() {
  syncDiffScroll('left')
}

function onDiffRightScroll() {
  syncDiffScroll('right')
}

// 源侧滚动时，同步另一侧及高亮层、行号栏
function syncDiffScroll(source) {
  const srcTa = source === 'left' ? diffLeftTextareaRef.value : diffRightTextareaRef.value
  const dstTa = source === 'left' ? diffRightTextareaRef.value : diffLeftTextareaRef.value
  const srcHl = source === 'left' ? diffLeftHighlightRef.value : diffRightHighlightRef.value
  const dstHl = source === 'left' ? diffRightHighlightRef.value : diffLeftHighlightRef.value
  const srcGt = source === 'left' ? diffLeftGutterRef.value : diffRightGutterRef.value
  const dstGt = source === 'left' ? diffRightGutterRef.value : diffLeftGutterRef.value
  if (!srcTa) return
  if (dstTa) {
    dstTa.scrollTop = srcTa.scrollTop
    // 左右同步只同步垂直滚动，横向滚动保持独立以避免错位
  }
  if (srcHl) {
    srcHl.scrollTop = srcTa.scrollTop
    srcHl.scrollLeft = srcTa.scrollLeft
  }
  if (dstHl) {
    dstHl.scrollTop = srcTa.scrollTop
  }
  if (srcGt) srcGt.scrollTop = srcTa.scrollTop
  if (dstGt) dstGt.scrollTop = srcTa.scrollTop
}

function refreshDiffPane(side) {
  const ta = side === 'left' ? diffLeftTextareaRef.value : diffRightTextareaRef.value
  const hl = side === 'left' ? diffLeftHighlightRef.value : diffRightHighlightRef.value
  const gutter = side === 'left' ? diffLeftGutterRef.value : diffRightGutterRef.value
  if (!ta || !hl) return
  const text = ta.value
  // 仅在合法 JSON 时高亮（不合法就退回普通文本，避免抛错）
  let html = ''
  try {
    JSON.parse(text)
    html = highlightJSON(text)
  } catch (e) {
    // 不合法时，按普通文本转义后逐行包装为 editor-line
    const lines = text.split('\n')
    html = lines.map((line, i) =>
      '<span class="editor-line" data-line="' + i + '">' + (htmlEncode(line) || '&nbsp;') + '</span>'
    ).join('')
  }
  hl.innerHTML = html
  // 渲染行号栏
  if (gutter) {
    const lines = text.split('\n')
    const total = lines.length
    const numWidth = Math.max(3, String(total).length) * 8 + 8
    const gutterWidth = numWidth + 18
    gutter.style.width = gutterWidth + 'px'
    gutter.innerHTML = ''
    for (let i = 0; i < total; i++) {
      const ln = document.createElement('div')
      ln.className = 'gutter-line'
      const ns = document.createElement('span')
      ns.className = 'gutter-num'
      ns.textContent = String(i + 1)
      ns.style.width = numWidth + 'px'
      ln.appendChild(ns)
      gutter.appendChild(ln)
    }
  }
  applyDiffLineHighlights(side)
}

function copyDiffLeft() {
  const ta = diffLeftTextareaRef.value
  if (!ta) return
  copyTextToClipboard(ta.value)
    .then(() => showNotification('json', '已复制左侧 JSON', 'success'))
    .catch(() => showNotification('json', '复制失败', 'error'))
}

function copyDiffRight() {
  const ta = diffRightTextareaRef.value
  if (!ta) return
  copyTextToClipboard(ta.value)
    .then(() => showNotification('json', '已复制右侧 JSON', 'success'))
    .catch(() => showNotification('json', '复制失败', 'error'))
}

function runDiff() {
  diffError.value = ''
  const leftText = diffLeftText.value || ''
  const rightText = diffRightText.value || ''
  if (!leftText.trim() && !rightText.trim()) {
    diffError.value = '请输入两侧 JSON 后再进行对比'
    return
  }
  try {
    const result = diffJson(leftText, rightText)
    diffResult.value = result
    diffStats.value = countDiffs(result)
    rebuildDiffLines()
    // 刷新两个面板以显示差异行高亮
    refreshDiffPane('left')
    refreshDiffPane('right')
    if (diffStats.value.total === 0) {
      showNotification('json', '两侧 JSON 完全相同', 'success')
    } else {
      showNotification('json', '共发现 ' + diffStats.value.total + ' 处差异', 'info')
    }
  } catch (e) {
    diffError.value = e.message || '对比失败'
    diffLines.value = []
    diffNavList.value = []
    diffNavIndex.value = -1
    showNotification('json', diffError.value, 'error')
  }
}

// 将差异树展开为按行对齐的行对列表
// 每项: { leftLine, rightLine, type, key, leftText, rightText, leftLineNo, rightLineNo, node }
// type: 'unchanged' | 'added' | 'removed' | 'modified' | 'type-changed'
function rebuildDiffLines() {
  diffLines.value = []
  diffNavList.value = []
  diffNavIndex.value = -1
  if (!diffResult.value) return

  // 使用格式化后的两侧行数组建立行映射
  let leftFormatted = ''
  let rightFormatted = ''
  try {
    leftFormatted = JSON.stringify(JSON.parse(diffLeftText.value || 'null'), null, 2)
  } catch (e) {
    leftFormatted = diffLeftText.value || ''
  }
  try {
    rightFormatted = JSON.stringify(JSON.parse(diffRightText.value || 'null'), null, 2)
  } catch (e) {
    rightFormatted = diffRightText.value || ''
  }
  const leftLines = leftFormatted.split('\n')
  const rightLines = rightFormatted.split('\n')

  // 收集叶子差异节点（带 path）用于行级匹配
  // 只收集没有 children 的叶子节点，避免父节点（因含子差异被标记为 modified）
  // 错误地把自己的 key 所在行当作差异行高亮
  const leaves = []
  function walk(node, path) {
    if (!node) return
    const np = path.concat(node.key !== '' && node.key !== undefined ? [String(node.key)] : [])
    const hasChildren = node.children && node.children.length > 0
    if (node.type !== 'unchanged' && !hasChildren) {
      leaves.push({ node, path: np })
    }
    if (hasChildren) {
      node.children.forEach(c => walk(c, np))
    }
  }
  walk(diffResult.value, [])

  // 对每个差异叶子，在 leftLines/rightLines 中定位行
  // 使用 path 定位父节点起始行，再在该范围内查找 key 行或第 N 项
  function findLineForLeaf(side, leaf) {
    const lines = side === 'left' ? leftLines : rightLines
    const key = leaf.node.key
    // path 不含根节点 key；用于逐层缩小查找范围
    const path = leaf.path || []
    // 从第 0 行开始作为父范围起点
    let parentStart = 0
    // 沿 path 逐层下钻，每次更新 parentStart 为找到的子节点起始行
    for (let pi = 0; pi < path.length; pi++) {
      const seg = path[pi]
      const quotedSeg = '"' + seg + '"'
      let found = -1
      for (let i = parentStart; i < lines.length; i++) {
        const ln = lines[i]
        if (ln.includes(quotedSeg + ':') || ln.includes(quotedSeg + ' :')) {
          found = i
          break
        }
      }
      if (found === -1) {
        // 数字段：找父级范围内第 N 个非结构行
        const numSeg = Number(seg)
        if (!Number.isNaN(numSeg)) {
          let count = 0
          for (let i = parentStart; i < lines.length; i++) {
            const t = lines[i].trim()
            if (!t || ['{', '}', '[', ']', '{,', '},', '],'].includes(t)) continue
            if (count === numSeg) { found = i; break }
            count++
          }
        }
        if (found === -1) break
      }
      parentStart = found
    }
    // 在 parentStart 之后查找本节点行
    // 1) 字符串 key：找 "key": 行
    if (typeof key === 'string' && key !== '') {
      const quotedKey = '"' + key + '"'
      for (let i = parentStart; i < lines.length; i++) {
        const ln = lines[i]
        if (ln.includes(quotedKey + ':') || ln.includes(quotedKey + ' :')) {
          return i
        }
      }
    }
    // 2) 数字 key（数组项）：找父级范围内第 key 项
    if (typeof key === 'number') {
      let count = 0
      for (let i = parentStart; i < lines.length; i++) {
        const t = lines[i].trim()
        if (!t || ['{', '}', '[', ']', '{,', '},', '],'].includes(t)) continue
        if (count === key) return i
        count++
      }
    }
    // 3) 兜底：返回 parentStart
    return parentStart >= 0 ? parentStart : -1
  }

  // 构建按行号分组的差异行索引
  const leftDiffMap = new Map() // lineIdx -> { type, node }
  const rightDiffMap = new Map()
  leaves.forEach(leaf => {
    const t = leaf.node.type
    if (t === 'added') {
      const ri = findLineForLeaf('right', leaf)
      if (ri >= 0) rightDiffMap.set(ri, { type: 'added', node: leaf.node })
    } else if (t === 'removed') {
      const li = findLineForLeaf('left', leaf)
      if (li >= 0) leftDiffMap.set(li, { type: 'removed', node: leaf.node })
    } else if (t === 'modified' || t === 'type-changed') {
      const li = findLineForLeaf('left', leaf)
      const ri = findLineForLeaf('right', leaf)
      if (li >= 0) leftDiffMap.set(li, { type: t, node: leaf.node })
      if (ri >= 0) rightDiffMap.set(ri, { type: t, node: leaf.node })
    }
  })

  // 行对齐：使用 LCS 简化策略，直接按行号配对（行号相同时配对，否则差异行单独占一行）
  // 这里采用按最大行数遍历，逐行配对
  const maxLines = Math.max(leftLines.length, rightLines.length)
  const aligned = []
  for (let i = 0; i < maxLines; i++) {
    const lLine = i < leftLines.length ? leftLines[i] : null
    const rLine = i < rightLines.length ? rightLines[i] : null
    const lDiff = leftDiffMap.get(i)
    const rDiff = rightDiffMap.get(i)
    let type = 'unchanged'
    if (lDiff && rDiff) type = lDiff.type
    else if (lDiff) type = 'removed'
    else if (rDiff) type = 'added'
    // 仅差异模式下，跳过未变化行
    if (!diffShowUnchanged.value && type === 'unchanged' && !lDiff && !rDiff) continue
    aligned.push({
      leftLine: i,
      rightLine: i,
      type,
      leftText: lLine,
      rightText: rLine,
      leftDiff: lDiff,
      rightDiff: rDiff
    })
  }
  diffLines.value = aligned

  // 构建导航列表（仅含差异行）
  const nav = []
  aligned.forEach((row, idx) => {
    if (row.type !== 'unchanged') {
      nav.push({ rowIdx: idx, lineNo: row.leftLine >= 0 ? row.leftLine : row.rightLine, type: row.type })
    }
  })
  diffNavList.value = nav
  diffNavIndex.value = nav.length > 0 ? 0 : -1
  if (nav.length > 0) {
    scrollToDiffLine(nav[0].rowIdx)
  }
}

// 应用行级差异高亮到对应面板的行
function applyDiffLineHighlights(side) {
  if (!diffResult.value) return
  const hl = side === 'left' ? diffLeftHighlightRef.value : diffRightHighlightRef.value
  if (!hl) return
  const lines = hl.querySelectorAll('.editor-line')
  // 清除已有差异类
  lines.forEach(ln => {
    ln.classList.remove('diff-line-added', 'diff-line-removed', 'diff-line-modified', 'diff-line-type-changed', 'diff-line-current')
  })
  if (diffLines.value.length === 0) return
  // 重新构建差异行映射（基于 diffLines，使用 side 专属的 lDiff/rDiff）
  // added 仅作用于右侧，removed 仅作用于左侧，modified/type-changed 双侧生效
  const sideMap = new Map()
  diffLines.value.forEach(row => {
    if (row.type === 'unchanged') return
    const diff = side === 'left' ? row.leftDiff : row.rightDiff
    if (!diff) return
    const lineNo = side === 'left' ? row.leftLine : row.rightLine
    if (lineNo == null || lineNo < 0) return
    sideMap.set(lineNo, diff.type)
  })
  sideMap.forEach((type, lineNo) => {
    const el = lines[lineNo]
    if (!el) return
    el.classList.add('diff-line-' + type)
  })
  // 高亮当前导航的差异行（仅在当前 side 有对应差异时才标记 current）
  if (diffNavIndex.value >= 0 && diffNavList.value.length > 0) {
    const cur = diffNavList.value[diffNavIndex.value]
    if (cur) {
      const row = diffLines.value[cur.rowIdx]
      if (row) {
        const diff = side === 'left' ? row.leftDiff : row.rightDiff
        if (diff) {
          const lineNo = side === 'left' ? row.leftLine : row.rightLine
          if (lineNo != null && lineNo >= 0) {
            const el = lines[lineNo]
            if (el) el.classList.add('diff-line-current')
          }
        }
      }
    }
  }
}

function navDiff(direction) {
  if (diffNavList.value.length === 0) return
  let idx = diffNavIndex.value + direction
  if (idx < 0) idx = diffNavList.value.length - 1
  if (idx >= diffNavList.value.length) idx = 0
  diffNavIndex.value = idx
  const target = diffNavList.value[idx]
  scrollToDiffLine(target.rowIdx)
  applyDiffLineHighlights('left')
  applyDiffLineHighlights('right')
}

function scrollToDiffLine(rowIdx) {
  const row = diffLines.value[rowIdx]
  if (!row) return
  const lineNo = row.leftLine >= 0 ? row.leftLine : row.rightLine
  if (lineNo < 0) return
  // 滚动左侧 textarea 到该行
  const ta = diffLeftTextareaRef.value
  if (ta) {
    const lineHeight = parseFloat(getComputedStyle(ta).lineHeight) || 18
    ta.scrollTop = lineNo * lineHeight
    syncDiffScroll('left')
  }
  applyDiffLineHighlights('left')
  applyDiffLineHighlights('right')
}

function applyPendingText() {
  const pending = pendingText.value
  if (!pending || pending.code !== 'json-tools' || typeof pending.text !== 'string') return
  pendingText.value = null
  diffMode.value = false
  editorText.value = pending.text
  nextTick(() => {
    const ta = getTextarea()
    if (!ta) return
    ta.value = pending.text
    foldedRanges.clear()
    refreshEditor()
  })
}
watch(pendingText, applyPendingText, { immediate: true })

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
  --search-bar-bg: #FFFFFF;          /* 搜索栏背景 */
  --search-bar-border: #E0E0E0;      /* 搜索栏边框 */
  --search-input-bg: #FFFFFF;        /* 搜索输入框背景 */
  --search-input-fg: #080808;        /* 搜索输入框文字 */
  --search-input-border: #D0D0D0;   /* 搜索输入框边框 */
  --search-input-focus-border: #0033B3; /* 搜索输入框聚焦边框 */
  --search-count-fg: #767A8A;        /* 搜索计数文字 */
  --search-count-no-result: #E53935; /* 搜索无结果计数颜色 */
  --search-opt-bg: transparent;      /* 搜索选项按钮背景 */
  --search-opt-fg: #767A8A;          /* 搜索选项按钮文字 */
  --search-opt-active-bg: #E8EAEC;  /* 搜索选项激活背景 */
  --search-opt-active-fg: #0033B3;  /* 搜索选项激活文字 */
  --search-opt-active-border: #C7CDD3; /* 搜索选项激活边框 */
  --search-nav-btn-bg: transparent;  /* 导航按钮背景 */
  --search-nav-btn-fg: #767A8A;     /* 导航按钮文字 */
  --search-nav-btn-hover-bg: #E8EAEC; /* 导航按钮悬停背景 */
  --search-match-bg: #FFE082;       /* 普通匹配高亮背景 */
  --search-match-fg: #080808;        /* 普通匹配文字 */
  --search-match-current-bg: #FF9800; /* 当前匹配高亮背景 */
  --search-match-current-fg: #FFFFFF; /* 当前匹配文字 */
  --search-close-hover-bg: #E8EAEC; /* 关闭按钮悬停背景 */
  --replace-btn-bg: #FFFFFF;        /* 替换按钮背景 */
  --replace-btn-fg: #080808;         /* 替换按钮文字 */
  --replace-btn-border: #D0D0D0;    /* 替换按钮边框 */
  --replace-btn-hover-bg: #F0F0F0;  /* 替换按钮悬停背景 */
  --replace-all-btn-bg: #4CAF50;    /* 全部替换按钮背景 */
  --replace-all-btn-fg: #FFFFFF;    /* 全部替换按钮文字 */
  --replace-all-btn-hover-bg: #45a049; /* 全部替换按钮悬停背景 */
  /* 对比模式 */
  --diff-toolbar-bg: #F5F5F5;          /* 对比工具栏背景 */
  --diff-toolbar-border: #E0E0E0;      /* 对比工具栏边框 */
  --diff-pane-header-bg: #F0F0F0;     /* 面板标题背景 */
  --diff-pane-header-fg: #555555;      /* 面板标题文字 */
  --diff-pane-border: #DDDDDD;         /* 面板分隔线 */
  --diff-error-bg: #FFF4F4;            /* 错误条背景 */
  --diff-error-fg: #D32F2F;            /* 错误条文字 */
  --diff-line-added-bg: #E6F4EA;       /* 新增行背景 */
  --diff-line-added-gutter: #1E8E3E;   /* 新增行号色 */
  --diff-line-removed-bg: #FCE8E6;    /* 删除行背景 */
  --diff-line-removed-gutter: #D93025; /* 删除行号色 */
  --diff-line-modified-bg: #FEF7E0;    /* 修改行背景 */
  --diff-line-modified-gutter: #F9AB00;/* 修改行号色 */
  --diff-line-type-changed-bg: #E8F0FE;/* 类型变化行背景 */
  --diff-line-type-changed-gutter: #1A73E8; /* 类型变化行号色 */
  --diff-line-current-bg: #FFE082;     /* 当前差异行背景 */
  --diff-line-current-outline: #FF9800;/* 当前差异行外框 */
  --diff-tool-btn-bg: #FFFFFF;        /* 对比工具按钮背景 */
  --diff-tool-btn-fg: #080808;        /* 对比工具按钮文字 */
  --diff-tool-btn-border: #DDDDDD;    /* 对比工具按钮边框 */
  --diff-tool-btn-hover-bg: #F0F0F0; /* 对比工具按钮悬停背景 */
  --diff-tool-btn-active-bg: #E8EAEC; /* 对比工具按钮激活背景 */
  --diff-tool-btn-active-fg: #0033B3; /* 对比工具按钮激活文字 */
  --diff-nav-count-fg: #767A8A;       /* 导航计数文字 */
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
  --search-bar-bg: #3C3F41;          /* 搜索栏背景 */
  --search-bar-border: #4E4E4E;      /* 搜索栏边框 */
  --search-input-bg: #2B2B2B;        /* 搜索输入框背景 */
  --search-input-fg: #BBBBBB;        /* 搜索输入框文字 */
  --search-input-border: #555555;   /* 搜索输入框边框 */
  --search-input-focus-border: #6897BB; /* 搜索输入框聚焦边框 */
  --search-count-fg: #8C8E92;        /* 搜索计数文字 */
  --search-count-no-result: #FF6B6B; /* 搜索无结果计数颜色 */
  --search-opt-bg: transparent;      /* 搜索选项按钮背景 */
  --search-opt-fg: #8C8E92;          /* 搜索选项按钮文字 */
  --search-opt-active-bg: #4E4E4E;  /* 搜索选项激活背景 */
  --search-opt-active-fg: #6897BB;  /* 搜索选项激活文字 */
  --search-opt-active-border: #6897BB; /* 搜索选项激活边框 */
  --search-nav-btn-bg: transparent;  /* 导航按钮背景 */
  --search-nav-btn-fg: #8C8E92;     /* 导航按钮文字 */
  --search-nav-btn-hover-bg: #4E4E4E; /* 导航按钮悬停背景 */
  --search-match-bg: #5A5A2A;       /* 普通匹配高亮背景 */
  --search-match-fg: #BBBBBB;        /* 普通匹配文字 */
  --search-match-current-bg: #CC7832; /* 当前匹配高亮背景 */
  --search-match-current-fg: #FFFFFF; /* 当前匹配文字 */
  --search-close-hover-bg: #4E4E4E; /* 关闭按钮悬停背景 */
  --replace-btn-bg: #4E4E4E;        /* 替换按钮背景 */
  --replace-btn-fg: #BBBBBB;         /* 替换按钮文字 */
  --replace-btn-border: #555555;    /* 替换按钮边框 */
  --replace-btn-hover-bg: #5A5A5A;  /* 替换按钮悬停背景 */
  --replace-all-btn-bg: #4CAF50;    /* 全部替换按钮背景 */
  --replace-all-btn-fg: #FFFFFF;    /* 全部替换按钮文字 */
  --replace-all-btn-hover-bg: #45a049; /* 全部替换按钮悬停背景 */
  /* 对比模式 */
  --diff-toolbar-bg: #3C3F41;
  --diff-toolbar-border: #4E4E4E;
  --diff-pane-header-bg: #323233;
  --diff-pane-header-fg: #A9B7C6;
  --diff-pane-border: #4E4E4E;
  --diff-error-bg: #3D2929;
  --diff-error-fg: #FF6B6B;
  --diff-line-added-bg: #2D3B2A;
  --diff-line-added-gutter: #6A8759;
  --diff-line-removed-bg: #3D2A2A;
  --diff-line-removed-gutter: #FF6B6B;
  --diff-line-modified-bg: #3D382A;
  --diff-line-modified-gutter: #CC7832;
  --diff-line-type-changed-bg: #2A313D;
  --diff-line-type-changed-gutter: #6897BB;
  --diff-line-current-bg: #5A4A1A;
  --diff-line-current-outline: #CC7832;
  --diff-tool-btn-bg: #4E4E4E;
  --diff-tool-btn-fg: #BBBBBB;
  --diff-tool-btn-border: #555555;
  --diff-tool-btn-hover-bg: #5A5A5A;
  --diff-tool-btn-active-bg: #4E4E4E;
  --diff-tool-btn-active-fg: #6897BB;
  --diff-nav-count-fg: #8C8E92;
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
  --search-bar-bg: #2B2D30;          /* 搜索栏背景 */
  --search-bar-border: #393B40;      /* 搜索栏边框 */
  --search-input-bg: #1E1F22;        /* 搜索输入框背景 */
  --search-input-fg: #BCBEC4;        /* 搜索输入框文字 */
  --search-input-border: #43454A;   /* 搜索输入框边框 */
  --search-input-focus-border: #2AACB8; /* 搜索输入框聚焦边框 */
  --search-count-fg: #7A7D85;        /* 搜索计数文字 */
  --search-count-no-result: #FF6B6B; /* 搜索无结果计数颜色 */
  --search-opt-bg: transparent;      /* 搜索选项按钮背景 */
  --search-opt-fg: #7A7D85;          /* 搜索选项按钮文字 */
  --search-opt-active-bg: #43454A;  /* 搜索选项激活背景 */
  --search-opt-active-fg: #2AACB8;  /* 搜索选项激活文字 */
  --search-opt-active-border: #2AACB8; /* 搜索选项激活边框 */
  --search-nav-btn-bg: transparent;  /* 导航按钮背景 */
  --search-nav-btn-fg: #7A7D85;     /* 导航按钮文字 */
  --search-nav-btn-hover-bg: #43454A; /* 导航按钮悬停背景 */
  --search-match-bg: #3A3C42;       /* 普通匹配高亮背景 */
  --search-match-fg: #BCBEC4;        /* 普通匹配文字 */
  --search-match-current-bg: #2AACB8; /* 当前匹配高亮背景 */
  --search-match-current-fg: #1E1F22; /* 当前匹配文字 */
  --search-close-hover-bg: #43454A; /* 关闭按钮悬停背景 */
  --replace-btn-bg: #393B40;        /* 替换按钮背景 */
  --replace-btn-fg: #BCBEC4;         /* 替换按钮文字 */
  --replace-btn-border: #43454A;    /* 替换按钮边框 */
  --replace-btn-hover-bg: #43454A;  /* 替换按钮悬停背景 */
  --replace-all-btn-bg: #4CAF50;    /* 全部替换按钮背景 */
  --replace-all-btn-fg: #FFFFFF;    /* 全部替换按钮文字 */
  --replace-all-btn-hover-bg: #45a049; /* 全部替换按钮悬停背景 */
  /* 对比模式 */
  --diff-toolbar-bg: #2B2D30;
  --diff-toolbar-border: #393B40;
  --diff-pane-header-bg: #232428;
  --diff-pane-header-fg: #BCBEC4;
  --diff-pane-border: #393B40;
  --diff-error-bg: #3A2A2A;
  --diff-error-fg: #FF6B6B;
  --diff-line-added-bg: #1F2D23;
  --diff-line-added-gutter: #6AAB73;
  --diff-line-removed-bg: #33201F;
  --diff-line-removed-gutter: #FF6B6B;
  --diff-line-modified-bg: #3A2F1A;
  --diff-line-modified-gutter: #CF8E6D;
  --diff-line-type-changed-bg: #1F2A3A;
  --diff-line-type-changed-gutter: #2AACB8;
  --diff-line-current-bg: #3A3C42;
  --diff-line-current-outline: #2AACB8;
  --diff-tool-btn-bg: #393B40;
  --diff-tool-btn-fg: #BCBEC4;
  --diff-tool-btn-border: #43454A;
  --diff-tool-btn-hover-bg: #43454A;
  --diff-tool-btn-active-bg: #43454A;
  --diff-tool-btn-active-fg: #2AACB8;
  --diff-nav-count-fg: #7A7D85;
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

.json-panel .gutter-line {
  display: block;
  height: 20px;
  line-height: 20px;
  padding-left: 6px;
  position: relative;
  white-space: nowrap;
}

.json-panel .gutter-line.caret-row .gutter-num {
  color: var(--gutter-num-active);
}

.json-panel .gutter-num {
  display: inline-block;
  text-align: left;
  font-family: 'JetBrains Mono', 'Fira Code', 'Consolas', 'Courier New', monospace;
  font-size: 12px;
  color: var(--gutter-num);
  cursor: default;
  vertical-align: middle;
}

.json-panel .gutter-fold {
  display: inline-block;
  width: 14px;
  height: 14px;
  font-size: 10px;
  line-height: 14px;
  text-align: center;
  cursor: pointer;
  color: var(--gutter-fold);
  border-radius: 2px;
  vertical-align: middle;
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

/* ============ 搜索替换栏样式 ============ */
.json-panel .search-replace-bar {
  position: absolute;
  top: 8px;
  right: 12px;
  z-index: 20;
  background: var(--search-bar-bg);
  border: 1px solid var(--search-bar-border);
  border-radius: 6px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
  padding: 6px;
  min-width: 380px;
  max-width: 520px;
  font-family: 'JetBrains Mono', 'Fira Code', 'Consolas', 'Courier New', monospace;
  font-size: 12px;
  pointer-events: auto;
}

.json-panel .search-row,
.json-panel .replace-row {
  display: flex;
  align-items: center;
  gap: 4px;
}

.json-panel .replace-row {
  margin-top: 4px;
}

.json-panel .search-input-wrap,
.json-panel .replace-input-wrap {
  position: relative;
  flex: 1;
  min-width: 0;
}

.json-panel .search-input,
.json-panel .replace-input {
  width: 100%;
  padding: 4px 8px;
  padding-right: 56px;
  border: 1px solid var(--search-input-border);
  border-radius: 3px;
  background: var(--search-input-bg);
  color: var(--search-input-fg);
  font-family: inherit;
  font-size: 12px;
  outline: none;
  box-sizing: border-box;
}

.json-panel .replace-input {
  padding-right: 8px;
}

.json-panel .search-input:focus,
.json-panel .replace-input:focus {
  border-color: var(--search-input-focus-border);
}

.json-panel .search-count {
  position: absolute;
  right: 6px;
  top: 50%;
  transform: translateY(-50%);
  font-size: 11px;
  color: var(--search-count-fg);
  pointer-events: none;
  white-space: nowrap;
}

.json-panel .search-count.no-result {
  color: var(--search-count-no-result);
}

.json-panel .search-options {
  display: flex;
  gap: 2px;
}

.json-panel .search-opt {
  min-width: 24px;
  height: 24px;
  padding: 0 6px;
  border: 1px solid transparent;
  background: var(--search-opt-bg);
  color: var(--search-opt-fg);
  cursor: pointer;
  border-radius: 3px;
  font-family: inherit;
  font-size: 11px;
  font-weight: 600;
  transition: all 0.15s;
}

.json-panel .search-opt:hover {
  background: var(--search-opt-active-bg);
}

.json-panel .search-opt.active {
  background: var(--search-opt-active-bg);
  color: var(--search-opt-active-fg);
  border-color: var(--search-opt-active-border);
}

.json-panel .search-opt.regex-opt {
  font-family: 'JetBrains Mono', 'Fira Code', 'Consolas', 'Courier New', monospace;
}

.json-panel .search-nav {
  display: flex;
  gap: 2px;
}

.json-panel .search-nav-btn {
  min-width: 24px;
  height: 24px;
  padding: 0 6px;
  border: none;
  background: var(--search-nav-btn-bg);
  color: var(--search-nav-btn-fg);
  cursor: pointer;
  border-radius: 3px;
  font-size: 10px;
  transition: all 0.15s;
}

.json-panel .search-nav-btn:hover:not(:disabled) {
  background: var(--search-nav-btn-hover-bg);
}

.json-panel .search-nav-btn:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}

.json-panel .search-toggle-replace {
  min-width: 24px;
  height: 24px;
  padding: 0 6px;
  border: 1px solid transparent;
  background: var(--search-opt-bg);
  color: var(--search-opt-fg);
  cursor: pointer;
  border-radius: 3px;
  font-size: 12px;
  transition: all 0.15s;
}

.json-panel .search-toggle-replace:hover {
  background: var(--search-opt-active-bg);
}

.json-panel .search-toggle-replace.active {
  background: var(--search-opt-active-bg);
  color: var(--search-opt-active-fg);
  border-color: var(--search-opt-active-border);
}

.json-panel .search-close {
  min-width: 24px;
  height: 24px;
  padding: 0 6px;
  border: none;
  background: var(--search-opt-bg);
  color: var(--search-opt-fg);
  cursor: pointer;
  border-radius: 3px;
  font-size: 12px;
  transition: all 0.15s;
}

.json-panel .search-close:hover {
  background: var(--search-close-hover-bg);
}

.json-panel .replace-actions {
  display: flex;
  gap: 4px;
}

.json-panel .replace-btn {
  padding: 4px 10px;
  border: 1px solid var(--replace-btn-border);
  background: var(--replace-btn-bg);
  color: var(--replace-btn-fg);
  cursor: pointer;
  border-radius: 3px;
  font-family: inherit;
  font-size: 11px;
  white-space: nowrap;
  transition: all 0.15s;
}

.json-panel .replace-btn:hover:not(:disabled) {
  background: var(--replace-btn-hover-bg);
}

.json-panel .replace-btn:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}

.json-panel .replace-btn.replace-all-btn {
  background: var(--replace-all-btn-bg);
  color: var(--replace-all-btn-fg);
  border-color: var(--replace-all-btn-bg);
}

.json-panel .replace-btn.replace-all-btn:hover:not(:disabled) {
  background: var(--replace-all-btn-hover-bg);
  border-color: var(--replace-all-btn-hover-bg);
}

/* ============ 搜索匹配高亮样式 ============ */
.json-panel .editor-highlight .search-match {
  background: var(--search-match-bg);
  color: var(--search-match-fg);
  border-radius: 2px;
  padding: 0 1px;
  margin: 0 -1px;
}

.json-panel .editor-highlight .search-match-current {
  background: var(--search-match-current-bg);
  color: var(--search-match-current-fg);
  border-radius: 2px;
  padding: 0 1px;
  margin: 0 -1px;
  font-weight: 600;
  box-shadow: 0 0 0 1px var(--search-match-current-bg);
}

/* ============ JSON 对比模式样式 ============ */
.json-panel .json-diff-wrapper {
  display: flex;
  flex-direction: column;
  flex: 1 1 auto;
  min-height: 0;
  overflow: hidden;
  background: var(--editor-bg);
}

.json-panel .diff-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 6px 12px;
  background: var(--diff-toolbar-bg);
  border-bottom: 1px solid var(--diff-toolbar-border);
  flex-shrink: 0;
  flex-wrap: wrap;
  gap: 6px;
}

.json-panel .diff-toolbar-left,
.json-panel .diff-toolbar-right {
  display: flex;
  align-items: center;
  gap: 4px;
  flex-wrap: wrap;
}

.json-panel .diff-label {
  font-size: 12px;
  color: var(--diff-tool-btn-fg);
  margin-right: 4px;
  font-weight: 500;
}

.json-panel .diff-tool-btn {
  background: var(--diff-tool-btn-bg);
  color: var(--diff-tool-btn-fg);
  border: 1px solid var(--diff-tool-btn-border);
  padding: 3px 10px;
  border-radius: 4px;
  font-size: 12px;
  cursor: pointer;
  transition: background 0.12s, color 0.12s;
  white-space: nowrap;
}
.json-panel .diff-tool-btn:hover:not(:disabled) {
  background: var(--diff-tool-btn-hover-bg);
}
.json-panel .diff-tool-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}
.json-panel .diff-tool-btn.active {
  background: var(--diff-tool-btn-active-bg);
  color: var(--diff-tool-btn-active-fg);
  border-color: var(--diff-tool-btn-active-fg);
}
.json-panel .diff-close-btn {
  margin-left: 4px;
  font-weight: 500;
}

.json-panel .diff-toolbar-sep {
  display: inline-block;
  width: 1px;
  height: 16px;
  background: var(--diff-tool-btn-border);
  margin: 0 4px;
}

.json-panel .diff-nav-count {
  font-size: 12px;
  color: var(--diff-nav-count-fg);
  padding: 0 6px;
  min-width: 40px;
  text-align: center;
}

.json-panel .diff-stats {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  margin-right: 4px;
  font-size: 12px;
  font-weight: 500;
}
.json-panel .diff-stats .stat-added { color: var(--diff-line-added-gutter); }
.json-panel .diff-stats .stat-removed { color: var(--diff-line-removed-gutter); }
.json-panel .diff-stats .stat-modified { color: var(--diff-line-modified-gutter); }
.json-panel .diff-stats .stat-type-changed { color: var(--diff-line-type-changed-gutter); }

.json-panel .diff-error-bar {
  padding: 6px 12px;
  background: var(--diff-error-bg);
  color: var(--diff-error-fg);
  font-size: 12px;
  border-bottom: 1px solid var(--diff-error-fg);
  flex-shrink: 0;
  word-break: break-all;
}

.json-panel .diff-content {
  display: flex;
  flex: 1 1 auto;
  min-height: 0;
  overflow: hidden;
}
.json-panel .diff-content.layout-horizontal {
  flex-direction: row;
}
.json-panel .diff-content.layout-vertical {
  flex-direction: column;
}

.json-panel .diff-pane {
  flex: 1 1 50%;
  display: flex;
  flex-direction: column;
  min-width: 0;
  min-height: 0;
  overflow: hidden;
}
.json-panel .diff-content.layout-horizontal .diff-pane-left {
  border-right: 1px solid var(--diff-pane-border);
}
.json-panel .diff-content.layout-vertical .diff-pane-left {
  border-bottom: 1px solid var(--diff-pane-border);
}

.json-panel .diff-pane-header {
  padding: 4px 10px;
  background: var(--diff-pane-header-bg);
  color: var(--diff-pane-header-fg);
  font-size: 12px;
  border-bottom: 1px solid var(--diff-pane-border);
  flex-shrink: 0;
}

.json-panel .diff-editor-wrapper {
  flex: 1 1 auto;
  display: flex;
  min-height: 0;
  overflow: hidden;
  position: relative;
}

.json-panel .diff-gutter {
  background: var(--gutter-bg);
  border-right: 1px solid var(--gutter-border);
  flex-shrink: 0;
  overflow: hidden;
}

.json-panel .diff-highlight {
  flex: 1 1 auto;
  overflow: auto;
  pointer-events: none;
  white-space: pre;
  word-wrap: normal;
  background: var(--editor-bg);
}

.json-panel .diff-textarea {
  flex: 1 1 auto;
  resize: none;
  outline: none;
  border: none;
  background: transparent;
  color: transparent;
  caret-color: var(--caret-color);
  padding: 8px 12px;
  font-family: "JetBrains Mono", "Consolas", "Courier New", monospace;
  font-size: 13px;
  line-height: 1.5;
  white-space: pre;
  word-wrap: normal;
  overflow: auto;
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  z-index: 2;
}

/* 行级差异高亮 */
.json-panel .editor-highlight.diff-highlight .editor-line.diff-line-added {
  background: var(--diff-line-added-bg);
  display: block;
}
.json-panel .editor-highlight.diff-highlight .editor-line.diff-line-removed {
  background: var(--diff-line-removed-bg);
  display: block;
}
.json-panel .editor-highlight.diff-highlight .editor-line.diff-line-modified {
  background: var(--diff-line-modified-bg);
  display: block;
}
.json-panel .editor-highlight.diff-highlight .editor-line.diff-line-type-changed {
  background: var(--diff-line-type-changed-bg);
  display: block;
}
.json-panel .editor-highlight.diff-highlight .editor-line.diff-line-current {
  outline: 1px solid var(--diff-line-current-outline);
  outline-offset: -1px;
  background: var(--diff-line-current-bg) !important;
}

/* 差异行号栏行颜色（通过相邻面板的行高亮视觉传递，行号栏自身保持原色以保证行号可读） */
.json-panel .diff-gutter .gutter-line {
  height: 1.5em;
  line-height: 1.5;
}
</style>
