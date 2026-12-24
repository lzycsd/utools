<template>
  <div
    ref="rootRef"
    class="capture-root"
    :class="{ 'is-selected': phase === 'selected' }"
    @mousedown="onRootMouseDown"
    @mousemove="onRootMouseMove"
    @mouseleave="onRootMouseLeave"
    @dblclick="onRootDblClick"
    @contextmenu.prevent="onContextMenu"
    @wheel.prevent
  >
    <img
      v-if="snapshotSrc"
      :key="imgKey"
      ref="snapshotImg"
      class="snapshot-img"
      :src="snapshotSrc"
      alt=""
      draggable="false"
      @load="onSnapshotLoad($event)"
      @error="onSnapshotError"
    />

    <div v-if="imgReady && phase === 'idle'" class="capture-hint">
      <span>拖拽选择截图区域</span>
      <span class="dot">·</span>
      <span>Ctrl+A 全屏</span>
      <span class="dot">·</span>
      <span>右键 / Esc 取消</span>
    </div>

    <div v-if="selection" class="selection-box" :style="selectionStyle" @mousedown.stop="onSelectionMouseDown">
      <canvas v-show="phase === 'selected'" ref="annoCanvas" class="anno-canvas"></canvas>

      <template v-if="phase === 'selected' && !isExporting">
        <div
          v-for="h in handles"
          :key="h.dir"
          class="sel-handle"
          :style="h.style"
          @mousedown.stop.prevent="startResize(h.dir, $event)"
        ></div>
      </template>

      <div v-if="sizeLabel && phase !== 'idle'" class="size-label" :style="sizeLabelStyle">{{ sizeLabel }}</div>

      <textarea
        v-if="editingText"
        ref="textInputRef"
        v-model="editingText.text"
        class="text-editor"
        :style="textEditorStyle"
        spellcheck="false"
        @mousedown.stop
        @keydown="onTextEditorKeydown"
        @input="onTextEditorInput"
        @blur="commitText"
      ></textarea>
    </div>

    <div v-show="magnifier.visible" class="magnifier" :style="magnifierStyle">
      <canvas ref="magCanvas" class="magnifier-canvas"></canvas>
      <div class="magnifier-info">
        <div class="mag-row">
          <span class="mag-swatch" :style="{ background: magnifier.hex }"></span>
          <span class="mag-hex">{{ magnifier.hex.toUpperCase() }}</span>
        </div>
        <div class="mag-row mag-sub">
          <span>{{ magnifier.rgb }}</span>
          <span v-if="sizeLabel">{{ sizeLabel }}</span>
        </div>
      </div>
    </div>

    <div
      v-if="phase === 'selected' && !isExporting && !editingText"
      ref="toolbarRef"
      class="capture-toolbar"
      :style="toolbarStyle"
      @mousedown.stop
      @contextmenu.stop.prevent
    >
      <div class="toolbar-row">
        <button
          v-for="tool in TOOLS"
          :key="tool.id"
          class="tool-btn"
          :class="{ active: activeTool === tool.id }"
          :title="tool.label + ' (' + tool.key + ')'"
          @click="setTool(tool.id)"
        >
          <component :is="tool.icon" :size="14" />
        </button>
        <span class="toolbar-sep"></span>
        <button class="tool-btn" :disabled="!canUndo" title="撤销 (Ctrl+Z)" @click="undo">
          <Undo2Icon :size="14" />
        </button>
        <button class="tool-btn" :disabled="!canRedo" title="重做 (Ctrl+Y)" @click="redo">
          <Redo2Icon :size="14" />
        </button>
        <template v-if="selectedObjectId">
          <span class="toolbar-sep"></span>
          <button class="tool-btn" title="上移一层" @click="moveLayer('up')">
            <ArrowUpIcon :size="14" />
          </button>
          <button class="tool-btn" title="下移一层" @click="moveLayer('down')">
            <ArrowDownIcon :size="14" />
          </button>
          <button class="tool-btn danger" title="删除标注 (Delete)" @click="deleteSelectedObject">
            <Trash2Icon :size="14" />
          </button>
        </template>
      </div>

      <div class="toolbar-row">
        <div class="color-swatches">
          <button
            v-for="c in COLORS"
            :key="c"
            class="color-swatch"
            :class="{ active: color === c }"
            :style="{ background: c }"
            :title="c"
            @click="applyColor(c)"
          ></button>
          <label class="color-custom" title="自定义颜色">
            <input type="color" :value="color" @input="onCustomColorInput" @change="onCustomColorChange" />
            <span class="color-custom-inner" :style="{ background: color }"></span>
          </label>
        </div>
        <span class="toolbar-sep"></span>
        <label class="size-control" title="线条粗细">
          <span>粗细</span>
          <input v-model.number="strokeSize" type="range" min="1" max="12" step="1" @change="onStrokeChange" />
        </label>
        <label class="size-control" title="文字/序号字号">
          <span>字号</span>
          <input v-model.number="fontSize" type="range" min="12" max="40" step="1" @change="onFontSizeChange" />
        </label>
        <span class="toolbar-sep"></span>
        <div class="action-buttons">
          <button class="action-btn primary" title="复制到剪贴板 (Enter)" @click="performAction('copy')">
            <CopyIcon :size="13" /> 复制
          </button>
          <button class="action-btn" title="保存 (Ctrl+S)" @click="performAction('save')">
            <SaveIcon :size="13" /> 保存
          </button>
          <button class="action-btn" title="置顶贴图 (Ctrl+T / 鼠标中键)" @click="performAction('pin')">
            <PinIcon :size="13" /> 贴图
          </button>
          <button class="action-btn" title="取消 (Esc)" @click="cancelAll">
            <XIcon :size="13" /> 取消
          </button>
        </div>
      </div>
    </div>

    <div v-if="isExporting" class="capture-busy">
      <span class="busy-spinner"></span>
      <span>{{ busyText }}</span>
    </div>

    <div v-if="toastMsg" class="capture-toast">{{ toastMsg }}</div>
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted, onBeforeUnmount, nextTick, watch } from 'vue'
import {
  MousePointer2 as MousePointer2Icon,
  Square as SquareIcon,
  Circle as CircleIcon,
  MoveUpRight as MoveUpRightIcon,
  Minus as MinusIcon,
  Pencil as PencilIcon,
  Type as TypeIcon,
  Hash as HashIcon,
  Grid3X3 as Grid3X3Icon,
  Brush as BrushIcon,
  Highlighter as HighlighterIcon,
  Flashlight as FlashlightIcon,
  Undo2 as Undo2Icon,
  Redo2 as Redo2Icon,
  ArrowUp as ArrowUpIcon,
  ArrowDown as ArrowDownIcon,
  Trash2 as Trash2Icon,
  Copy as CopyIcon,
  Save as SaveIcon,
  Pin as PinIcon,
  X as XIcon
} from 'lucide-vue-next'
import { drawObject, getObjectBounds, hitTestObject, translateObject, normalizeRect } from './draw'

const MIN_SEL = 10
const HANDLE_SIZE = 8
const MAG_SIZE = 130
const MAG_SAMPLES = 13
const MAG_W = 138
const MAG_H = 180

const COLORS = ['#f5222d', '#fa8c16', '#fadb14', '#52c41a', '#1677ff', '#722ed1', '#000000', '#ffffff']

const TOOLS = [
  { id: 'pointer', icon: MousePointer2Icon, label: '选择/移动标注', key: 'V' },
  { id: 'rect', icon: SquareIcon, label: '矩形', key: 'R' },
  { id: 'ellipse', icon: CircleIcon, label: '椭圆', key: 'E' },
  { id: 'arrow', icon: MoveUpRightIcon, label: '箭头', key: 'A' },
  { id: 'line', icon: MinusIcon, label: '直线', key: 'L' },
  { id: 'pen', icon: PencilIcon, label: '画笔', key: 'P' },
  { id: 'text', icon: TypeIcon, label: '文字', key: 'T' },
  { id: 'number', icon: HashIcon, label: '序号', key: 'N' },
  { id: 'mosaic', icon: Grid3X3Icon, label: '矩形马赛克', key: 'M' },
  { id: 'mosaicBrush', icon: BrushIcon, label: '马赛克画笔', key: 'B' },
  { id: 'highlight', icon: HighlighterIcon, label: '高亮', key: 'H' },
  { id: 'spotlight', icon: FlashlightIcon, label: '聚光灯', key: 'O' }
]

const SHAPE_TOOLS = ['rect', 'ellipse', 'arrow', 'line', 'mosaic', 'highlight', 'spotlight']

const clamp = (v, min, max) => Math.min(max, Math.max(min, v))

let objectSeq = 0
function genId(prefix) {
  objectSeq += 1
  return prefix + '_' + Date.now().toString(36) + '_' + objectSeq
}

const meta = reactive({
  overlayId: '',
  sessionId: '',
  displayId: null,
  displayBounds: { x: 0, y: 0, width: 0, height: 0 },
  scaleFactor: 1,
  isPrimary: false,
  cursorScreen: null
})

const rootRef = ref(null)
const snapshotImg = ref(null)
const annoCanvas = ref(null)
const magCanvas = ref(null)
const textInputRef = ref(null)
const toolbarRef = ref(null)

const snapshotSrc = ref('')
const imgKey = ref(0)
const imgReady = ref(false)
const phase = ref('idle')
const selection = ref(null)
const pxRatio = ref(1)
const viewport = reactive({ w: 0, h: 0 })
const activeTool = ref('pointer')
const color = ref('#f5222d')
const strokeSize = ref(3)
const fontSize = ref(18)
const objects = ref([])
const historyStack = ref([])
const redoStack = ref([])
const selectedObjectId = ref(null)
const previewObject = ref(null)
const editingText = ref(null)
const isExporting = ref(false)
const busyText = ref('正在处理...')
const toastMsg = ref('')
const readySent = ref(false)
const toolbarSize = reactive({ w: 0, h: 0 })

const magnifier = reactive({
  visible: false,
  x: 0,
  y: 0,
  cursorX: 0,
  cursorY: 0,
  hex: '#000000',
  rgb: 'rgb(0, 0, 0)'
})

const mosaicTmpCanvas = document.createElement('canvas')
let sampleCanvas = null
let sampleCtx = null
let toastTimer = null
let dragCleanup = null
let selectionDragActive = false
let actionDispatched = false

const canUndo = computed(() => historyStack.value.length > 0)
const canRedo = computed(() => redoStack.value.length > 0)

const selectionStyle = computed(() => {
  const s = selection.value
  if (!s) return {}
  return { left: s.x + 'px', top: s.y + 'px', width: s.w + 'px', height: s.h + 'px' }
})

const getSelectionPhysical = () => {
  const s = selection.value
  const img = snapshotImg.value
  if (!s || !img || !img.naturalWidth) return { srcX: 0, srcY: 0, physW: 0, physH: 0 }
  const r = pxRatio.value
  const srcX = clamp(Math.round(s.x * r), 0, Math.max(0, img.naturalWidth - 1))
  const srcY = clamp(Math.round(s.y * r), 0, Math.max(0, img.naturalHeight - 1))
  const physW = Math.max(1, Math.min(Math.round(s.w * r), img.naturalWidth - srcX))
  const physH = Math.max(1, Math.min(Math.round(s.h * r), img.naturalHeight - srcY))
  return { srcX, srcY, physW, physH }
}

const sizeLabel = computed(() => {
  if (!selection.value || phase.value === 'idle') return ''
  const { physW, physH } = getSelectionPhysical()
  if (!physW || !physH) return ''
  return `${physW} × ${physH}`
})

const sizeLabelStyle = computed(() => {
  const s = selection.value
  if (!s) return {}
  return { top: s.y >= 28 ? '-25px' : '4px' }
})

const magnifierStyle = computed(() => {
  const vw = viewport.w
  const vh = viewport.h
  let left = magnifier.cursorX + 18
  let top = magnifier.cursorY + 18
  if (left + MAG_W > vw - 4) left = magnifier.cursorX - MAG_W - 18
  if (top + MAG_H > vh - 4) top = magnifier.cursorY - MAG_H - 18
  left = clamp(left, 4, Math.max(4, vw - MAG_W - 4))
  top = clamp(top, 4, Math.max(4, vh - MAG_H - 4))
  return { left: left + 'px', top: top + 'px' }
})

const handles = computed(() => {
  const s = selection.value
  if (!s) return []
  const defs = [
    { dir: 'nw', x: 0, y: 0, cursor: 'nwse-resize' },
    { dir: 'n', x: 0.5, y: 0, cursor: 'ns-resize' },
    { dir: 'ne', x: 1, y: 0, cursor: 'nesw-resize' },
    { dir: 'e', x: 1, y: 0.5, cursor: 'ew-resize' },
    { dir: 'se', x: 1, y: 1, cursor: 'nwse-resize' },
    { dir: 's', x: 0.5, y: 1, cursor: 'ns-resize' },
    { dir: 'sw', x: 0, y: 1, cursor: 'nesw-resize' },
    { dir: 'w', x: 0, y: 0.5, cursor: 'ew-resize' }
  ]
  return defs.map(d => ({
    dir: d.dir,
    style: {
      cursor: d.cursor,
      left: d.x * s.w - HANDLE_SIZE / 2 + 'px',
      top: d.y * s.h - HANDLE_SIZE / 2 + 'px'
    }
  }))
})

const toolbarStyle = computed(() => {
  const s = selection.value
  if (!s) return {}
  const w = toolbarSize.w || 540
  const h = toolbarSize.h || 84
  const vw = viewport.w
  const vh = viewport.h
  let top = s.y + s.h + 10
  if (top + h > vh - 8) top = s.y - h - 10
  if (top < 8) top = Math.max(8, Math.min(vh - h - 8, s.y + s.h + 10))
  let left = s.x + s.w / 2 - w / 2
  left = clamp(left, 8, Math.max(8, vw - w - 8))
  return { left: left + 'px', top: top + 'px' }
})

const textEditorStyle = computed(() => {
  const ed = editingText.value
  if (!ed) return {}
  const r = pxRatio.value || 1
  return {
    left: ed.xPhys / r + 'px',
    top: ed.yPhys / r + 'px',
    fontSize: Math.max(8, fontSize.value) + 'px',
    color: color.value
  }
})

function updateViewport() {
  const root = rootRef.value
  const w = root && root.clientWidth ? root.clientWidth : window.innerWidth
  const h = root && root.clientHeight ? root.clientHeight : window.innerHeight
  viewport.w = w
  viewport.h = h
}

function showToast(message) {
  toastMsg.value = message
  if (toastTimer) clearTimeout(toastTimer)
  toastTimer = setTimeout(() => {
    toastMsg.value = ''
    toastTimer = null
  }, 2200)
}

function getSampleCtx() {
  if (!sampleCanvas) {
    sampleCanvas = document.createElement('canvas')
    sampleCanvas.width = 1
    sampleCanvas.height = 1
    sampleCtx = sampleCanvas.getContext('2d', { willReadFrequently: true })
  }
  return sampleCtx
}

function sampleColorAt(px, py) {
  const img = snapshotImg.value
  if (!img || !img.naturalWidth) return { hex: '#000000', rgb: 'rgb(0, 0, 0)' }
  try {
    const ctx = getSampleCtx()
    ctx.clearRect(0, 0, 1, 1)
    const sx = clamp(Math.floor(px), 0, img.naturalWidth - 1)
    const sy = clamp(Math.floor(py), 0, img.naturalHeight - 1)
    ctx.drawImage(img, sx, sy, 1, 1, 0, 0, 1, 1)
    const data = ctx.getImageData(0, 0, 1, 1).data
    const hex = '#' + [data[0], data[1], data[2]].map(v => v.toString(16).padStart(2, '0')).join('')
    return { hex, rgb: `rgb(${data[0]}, ${data[1]}, ${data[2]})` }
  } catch (e) {
    return { hex: '#000000', rgb: 'rgb(0, 0, 0)' }
  }
}

function drawMagnifier(cursorX, cursorY) {
  const img = snapshotImg.value
  const canvas = magCanvas.value
  if (!img || !canvas || !imgReady.value || !img.naturalWidth) return
  const dpr = window.devicePixelRatio || 1
  const sizePx = Math.max(1, Math.round(MAG_SIZE * dpr))
  if (canvas.width !== sizePx) {
    canvas.width = sizePx
    canvas.height = sizePx
  }
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  ctx.setTransform(1, 0, 0, 1, 0, 0)
  ctx.clearRect(0, 0, canvas.width, canvas.height)
  const r = pxRatio.value || 1
  const half = Math.floor(MAG_SAMPLES / 2)
  let sx = Math.floor(cursorX * r) - half
  let sy = Math.floor(cursorY * r) - half
  sx = clamp(sx, 0, Math.max(0, img.naturalWidth - MAG_SAMPLES))
  sy = clamp(sy, 0, Math.max(0, img.naturalHeight - MAG_SAMPLES))
  ctx.fillStyle = '#111'
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  ctx.imageSmoothingEnabled = false
  try {
    ctx.drawImage(img, sx, sy, MAG_SAMPLES, MAG_SAMPLES, 0, 0, canvas.width, canvas.height)
  } catch (e) {}

  const colorInfo = sampleColorAt(cursorX * r, cursorY * r)
  magnifier.hex = colorInfo.hex
  magnifier.rgb = colorInfo.rgb

  const cell = canvas.width / MAG_SAMPLES
  ctx.save()
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)'
  ctx.lineWidth = Math.max(1, dpr * 0.5)
  for (let i = 1; i < MAG_SAMPLES; i++) {
    ctx.beginPath()
    ctx.moveTo(i * cell, 0)
    ctx.lineTo(i * cell, canvas.height)
    ctx.stroke()
    ctx.beginPath()
    ctx.moveTo(0, i * cell)
    ctx.lineTo(canvas.width, i * cell)
    ctx.stroke()
  }
  ctx.strokeStyle = '#2f9bff'
  ctx.lineWidth = Math.max(2, dpr * 1.5)
  ctx.strokeRect(half * cell, half * cell, cell, cell)
  ctx.strokeStyle = 'rgba(47, 155, 255, 0.85)'
  ctx.lineWidth = Math.max(1, dpr)
  ctx.beginPath()
  ctx.moveTo(canvas.width / 2, 0)
  ctx.lineTo(canvas.width / 2, half * cell)
  ctx.moveTo(canvas.width / 2, (half + 1) * cell)
  ctx.lineTo(canvas.width / 2, canvas.height)
  ctx.moveTo(0, canvas.height / 2)
  ctx.lineTo(half * cell, canvas.height / 2)
  ctx.moveTo((half + 1) * cell, canvas.height / 2)
  ctx.lineTo(canvas.width, canvas.height / 2)
  ctx.stroke()
  ctx.restore()
}

function updateMagnifier(e) {
  const cursorX = clamp(e.clientX, 0, Math.max(0, viewport.w - 1))
  const cursorY = clamp(e.clientY, 0, Math.max(0, viewport.h - 1))
  magnifier.cursorX = cursorX
  magnifier.cursorY = cursorY
  magnifier.visible = true
  drawMagnifier(cursorX, cursorY)
}

function onRootMouseLeave() {
  if (!selectionDragActive) magnifier.visible = false
}

function stopWindowDrag() {
  if (dragCleanup) {
    dragCleanup()
    dragCleanup = null
  }
}

function startWindowDrag(onMove, onUp) {
  stopWindowDrag()
  const moveHandler = (ev) => {
    try {
      onMove(ev)
    } catch (e) {
      console.error(e)
    }
  }
  const upHandler = (ev) => {
    stopWindowDrag()
    try {
      if (onUp) onUp(ev)
    } catch (e) {
      console.error(e)
    }
  }
  window.addEventListener('mousemove', moveHandler, true)
  window.addEventListener('mouseup', upHandler, true)
  dragCleanup = () => {
    window.removeEventListener('mousemove', moveHandler, true)
    window.removeEventListener('mouseup', upHandler, true)
  }
}

function snapshotObjects() {
  return JSON.parse(JSON.stringify(objects.value))
}

function pushHistory(beforeSnapshot) {
  historyStack.value.push(beforeSnapshot)
  if (historyStack.value.length > 60) historyStack.value.shift()
  redoStack.value = []
}

function undo() {
  if (!historyStack.value.length) return
  redoStack.value.push(snapshotObjects())
  objects.value = historyStack.value.pop()
  selectedObjectId.value = null
  previewObject.value = null
  scheduleRender()
}

function redo() {
  if (!redoStack.value.length) return
  historyStack.value.push(snapshotObjects())
  objects.value = redoStack.value.pop()
  selectedObjectId.value = null
  previewObject.value = null
  scheduleRender()
}

let renderPending = false
function scheduleRender() {
  if (renderPending) return
  renderPending = true
  requestAnimationFrame(() => {
    renderPending = false
    renderAnnotations()
  })
}

function resizeAnnoCanvas() {
  const s = selection.value
  const canvas = annoCanvas.value
  if (!s || !canvas) return
  const { physW, physH } = getSelectionPhysical()
  const w = Math.max(1, physW)
  const h = Math.max(1, physH)
  if (canvas.width !== w) canvas.width = w
  if (canvas.height !== h) canvas.height = h
}

function renderAnnotations() {
  const s = selection.value
  const canvas = annoCanvas.value
  if (!s || !canvas || phase.value !== 'selected') return
  resizeAnnoCanvas()
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  ctx.setTransform(1, 0, 0, 1, 0, 0)
  ctx.clearRect(0, 0, canvas.width, canvas.height)
  const { srcX, srcY } = getSelectionPhysical()
  const env = {
    snapshotImg: snapshotImg.value,
    selPhysX: srcX,
    selPhysY: srcY,
    selWidth: canvas.width,
    selHeight: canvas.height,
    mosaicCanvas: mosaicTmpCanvas
  }
  objects.value.forEach(obj => drawObject(ctx, obj, env))
  if (previewObject.value) drawObject(ctx, previewObject.value, env)
  if (selectedObjectId.value) {
    const obj = objects.value.find(o => o.id === selectedObjectId.value)
    if (obj) {
      const b = getObjectBounds(obj)
      const pad = 6
      ctx.save()
      ctx.strokeStyle = '#2f9bff'
      ctx.lineWidth = Math.max(1, pxRatio.value)
      ctx.setLineDash([5 * pxRatio.value, 4 * pxRatio.value])
      ctx.strokeRect(b.x - pad, b.y - pad, b.w + pad * 2, b.h + pad * 2)
      ctx.restore()
    }
  }
}

function measureToolbar() {
  nextTick(() => {
    const el = toolbarRef.value
    if (el) {
      toolbarSize.w = el.offsetWidth
      toolbarSize.h = el.offsetHeight
    }
  })
}

function currentStyle() {
  return {
    color: color.value,
    lineWidth: Math.max(1, strokeSize.value * (pxRatio.value || 1)),
    fontSize: Math.max(8, fontSize.value * (pxRatio.value || 1))
  }
}

function toPhysicalPoint(e, clampToSelection = false) {
  const s = selection.value
  const r = pxRatio.value || 1
  if (!s) return { x: 0, y: 0 }
  let x = (e.clientX - s.x) * r
  let y = (e.clientY - s.y) * r
  if (clampToSelection) {
    x = clamp(x, 0, s.w * r)
    y = clamp(y, 0, s.h * r)
  }
  return { x, y }
}

function hitTestObjects(p) {
  for (let i = objects.value.length - 1; i >= 0; i--) {
    const obj = objects.value[i]
    if (hitTestObject(obj, p.x, p.y)) return obj
  }
  return null
}

function setTool(toolId) {
  activeTool.value = toolId
}

function applyColor(c) {
  color.value = c
  if (selectedObjectId.value) updateSelectedStyle({ color: c })
}

function onCustomColorInput(e) {
  color.value = e.target.value
}

function onCustomColorChange(e) {
  color.value = e.target.value
  if (selectedObjectId.value) updateSelectedStyle({ color: color.value })
}

function onStrokeChange() {
  if (selectedObjectId.value) {
    updateSelectedStyle({ lineWidth: Math.max(1, strokeSize.value * (pxRatio.value || 1)) })
  }
}

function onFontSizeChange() {
  if (selectedObjectId.value) {
    updateSelectedStyle({ fontSize: Math.max(8, fontSize.value * (pxRatio.value || 1)) })
  }
}

function updateSelectedStyle(patch) {
  const id = selectedObjectId.value
  if (!id) return
  const before = snapshotObjects()
  objects.value = objects.value.map(obj => {
    if (obj.id !== id) return obj
    return { ...obj, style: { ...(obj.style || {}), ...patch } }
  })
  pushHistory(before)
  scheduleRender()
}

function deleteSelectedObject() {
  if (!selectedObjectId.value) return
  const before = snapshotObjects()
  objects.value = objects.value.filter(obj => obj.id !== selectedObjectId.value)
  selectedObjectId.value = null
  pushHistory(before)
  scheduleRender()
}

function moveLayer(direction) {
  const id = selectedObjectId.value
  if (!id) return
  const arr = [...objects.value]
  const idx = arr.findIndex(o => o.id === id)
  if (idx === -1) return
  let target = idx
  if (direction === 'up') target = Math.min(arr.length - 1, idx + 1)
  else if (direction === 'down') target = Math.max(0, idx - 1)
  else if (direction === 'top') target = arr.length - 1
  else if (direction === 'bottom') target = 0
  if (target === idx) return
  const before = snapshotObjects()
  const [item] = arr.splice(idx, 1)
  arr.splice(target, 0, item)
  objects.value = arr
  pushHistory(before)
  scheduleRender()
}

function nextNumberValue() {
  let max = 0
  objects.value.forEach(obj => {
    if (obj.type === 'number' && Number(obj.number) > max) max = Number(obj.number)
  })
  return max + 1
}

function addNumberObject(p) {
  const before = snapshotObjects()
  const obj = {
    id: genId('obj'),
    type: 'number',
    x: p.x,
    y: p.y,
    number: nextNumberValue(),
    style: currentStyle()
  }
  pushHistory(before)
  objects.value = [...objects.value, obj]
  scheduleRender()
}

function startTextEdit(p) {
  selectedObjectId.value = null
  editingText.value = { text: '', xPhys: p.x, yPhys: p.y }
  nextTick(() => {
    const el = textInputRef.value
    if (el) {
      el.focus()
      onTextEditorInput({ target: el })
    }
  })
}

function onTextEditorInput(e) {
  const el = e && e.target
  if (!el) return
  el.style.height = 'auto'
  el.style.height = Math.max(22, el.scrollHeight) + 'px'
  el.style.width = Math.max(120, el.scrollWidth + 4) + 'px'
}

function onTextEditorKeydown(e) {
  e.stopPropagation()
  const ed = editingText.value
  if (!ed) return
  if (e.key === 'Escape') {
    e.preventDefault()
    cancelText()
  } else if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
    e.preventDefault()
    commitText()
  }
}

function commitText() {
  const ed = editingText.value
  if (!ed) return
  editingText.value = null
  const text = String(ed.text || '').replace(/\r\n/g, '\n')
  if (!text.trim()) return
  const before = snapshotObjects()
  const obj = {
    id: genId('obj'),
    type: 'text',
    x: ed.xPhys,
    y: ed.yPhys,
    text,
    style: currentStyle()
  }
  pushHistory(before)
  objects.value = [...objects.value, obj]
  scheduleRender()
}

function cancelText() {
  editingText.value = null
}

function adjustEndPoint(start, end, tool, shiftKey) {
  let { x, y } = end
  if (!shiftKey) return { x, y }
  if (['rect', 'ellipse', 'mosaic', 'highlight', 'spotlight'].includes(tool)) {
    const dx = x - start.x
    const dy = y - start.y
    const side = Math.max(Math.abs(dx), Math.abs(dy))
    return { x: start.x + (dx < 0 ? -side : side), y: start.y + (dy < 0 ? -side : side) }
  }
  if (tool === 'line' || tool === 'arrow') {
    const dx = x - start.x
    const dy = y - start.y
    if (!dx && !dy) return { x, y }
    const len = Math.hypot(dx, dy)
    const angle = Math.atan2(dy, dx)
    const step = Math.PI / 4
    const snapped = Math.round(angle / step) * step
    return { x: start.x + Math.cos(snapped) * len, y: start.y + Math.sin(snapped) * len }
  }
  return { x, y }
}

function buildShapeObject(tool, start, end, style) {
  if (tool === 'line' || tool === 'arrow') {
    return { id: genId('obj'), type: tool, x1: start.x, y1: start.y, x2: end.x, y2: end.y, style }
  }
  const rect = normalizeRect(start.x, start.y, end.x, end.y)
  const obj = { id: genId('obj'), type: tool, x: rect.x, y: rect.y, w: rect.w, h: rect.h, style }
  if (tool === 'mosaic') obj.blockSize = Math.max(6, Math.round(10 * (pxRatio.value || 1)))
  return obj
}

function isValidDrawing(obj) {
  if (!obj) return false
  const r = pxRatio.value || 1
  if (obj.type === 'pen') return Array.isArray(obj.points) && obj.points.length >= 2
  if (obj.type === 'mosaicBrush') return Array.isArray(obj.points) && obj.points.length >= 1
  if (obj.type === 'line' || obj.type === 'arrow') {
    return Math.hypot(obj.x2 - obj.x1, obj.y2 - obj.y1) >= 4 * r
  }
  return obj.w >= 3 * r && obj.h >= 3 * r
}

function createBrushObject(tool, start, style) {
  const obj = { id: genId('obj'), type: tool, points: [{ x: start.x, y: start.y }], style }
  if (tool === 'mosaicBrush') {
    const ratio = pxRatio.value || 1
    obj.blockSize = Math.max(6, Math.round(10 * ratio))
    obj.brushSize = Math.max(20, strokeSize.value * 6) * ratio
  }
  return obj
}

function startDrawing(tool, start) {
  const before = snapshotObjects()
  const style = currentStyle()
  let current
  if (tool === 'pen' || tool === 'mosaicBrush') {
    current = createBrushObject(tool, start, style)
  } else {
    current = buildShapeObject(tool, start, start, style)
  }
  previewObject.value = current
  scheduleRender()
  startWindowDrag((ev) => {
    const cp = clampPointToSelection(toPhysicalPoint(ev))
    if (tool === 'pen' || tool === 'mosaicBrush') {
      const pts = current.points
      const last = pts[pts.length - 1]
      if (!last || Math.hypot(cp.x - last.x, cp.y - last.y) >= Math.max(1, 1.2 * (pxRatio.value || 1))) {
        pts.push({ x: cp.x, y: cp.y })
        scheduleRender()
      }
    } else {
      const end = adjustEndPoint(start, cp, tool, ev.shiftKey)
      if (tool === 'line' || tool === 'arrow') {
        current.x1 = start.x
        current.y1 = start.y
        current.x2 = end.x
        current.y2 = end.y
      } else {
        const rect = normalizeRect(start.x, start.y, end.x, end.y)
        current.x = rect.x
        current.y = rect.y
        current.w = rect.w
        current.h = rect.h
      }
      scheduleRender()
    }
  }, () => {
    const obj = previewObject.value
    previewObject.value = null
    if (!obj || !isValidDrawing(obj)) {
      scheduleRender()
      return
    }
    pushHistory(before)
    objects.value = [...objects.value, obj]
    scheduleRender()
  })
}

function clampPointToSelection(p) {
  const s = selection.value
  const r = pxRatio.value || 1
  if (!s) return p
  return {
    x: clamp(p.x, 0, s.w * r),
    y: clamp(p.y, 0, s.h * r)
  }
}

function startObjectDrag(obj, e) {
  const startPhys = toPhysicalPoint(e)
  const startObj = JSON.parse(JSON.stringify(obj))
  const beforeSnapshot = snapshotObjects()
  let moved = false
  startWindowDrag((ev) => {
    const p = toPhysicalPoint(ev)
    const dx = p.x - startPhys.x
    const dy = p.y - startPhys.y
    if (Math.abs(dx) > 0.5 || Math.abs(dy) > 0.5) moved = true
    objects.value = objects.value.map(item => {
      if (item.id !== obj.id) return item
      const clone = JSON.parse(JSON.stringify(startObj))
      translateObject(clone, dx, dy)
      return clone
    })
    scheduleRender()
  }, () => {
    if (moved) pushHistory(beforeSnapshot)
    scheduleRender()
  })
}

function startResize(dir, e) {
  if (!selection.value || phase.value !== 'selected' || isExporting.value) return
  if (editingText.value) commitText()
  stopWindowDrag()
  const startSel = { ...selection.value }
  const startObjects = snapshotObjects()
  const startX = e.clientX
  const startY = e.clientY
  startWindowDrag((ev) => {
    const dx = ev.clientX - startX
    const dy = ev.clientY - startY
    let left = startSel.x
    let top = startSel.y
    let right = startSel.x + startSel.w
    let bottom = startSel.y + startSel.h
    if (dir.includes('w')) left = clamp(startSel.x + dx, 0, right - MIN_SEL)
    if (dir.includes('e')) right = clamp(startSel.x + startSel.w + dx, left + MIN_SEL, viewport.w)
    if (dir.includes('n')) top = clamp(startSel.y + dy, 0, bottom - MIN_SEL)
    if (dir.includes('s')) bottom = clamp(startSel.y + startSel.h + dy, top + MIN_SEL, viewport.h)
    const next = { x: left, y: top, w: right - left, h: bottom - top }
    selection.value = next
    const r = pxRatio.value || 1
    const deltaX = (next.x - startSel.x) * r
    const deltaY = (next.y - startSel.y) * r
    const cloned = JSON.parse(JSON.stringify(startObjects))
    if (deltaX !== 0 || deltaY !== 0) {
      cloned.forEach(obj => translateObject(obj, -deltaX, -deltaY))
    }
    objects.value = cloned
    nextTick(() => {
      resizeAnnoCanvas()
      scheduleRender()
    })
  }, () => {
    nextTick(() => {
      resizeAnnoCanvas()
      scheduleRender()
    })
  })
}

function onRootMouseDown(e) {
  if (e.button === 1) {
    e.preventDefault()
    if (phase.value === 'selected') performAction('pin')
    return
  }
  if (e.button !== 0) return
  if (isExporting.value || !imgReady.value) return
  if (phase.value === 'selecting') return
  if (editingText.value) {
    commitText()
    return
  }
  if (e.target && e.target.closest && e.target.closest('.capture-toolbar, .text-editor')) return
  e.preventDefault()
  startNewSelection(e)
}

function startNewSelection(e) {
  stopWindowDrag()
  const prev = (phase.value === 'selected' && selection.value)
    ? { selection: { ...selection.value }, phase: phase.value }
    : null
  const startX = clamp(e.clientX, 0, viewport.w)
  const startY = clamp(e.clientY, 0, viewport.h)
  phase.value = 'selecting'
  selection.value = { x: startX, y: startY, w: 0, h: 0 }
  selectionDragActive = true
  magnifier.visible = false
  startWindowDrag((ev) => {
    const cx = clamp(ev.clientX, 0, viewport.w)
    const cy = clamp(ev.clientY, 0, viewport.h)
    selection.value = normalizeRect(startX, startY, cx, cy)
    updateMagnifier(ev)
    magnifier.visible = true
  }, () => {
    selectionDragActive = false
    finalizeNewSelection(prev)
  })
}

function finalizeNewSelection(prev) {
  const s = selection.value
  if (!s || s.w < 5 || s.h < 5) {
    if (prev && prev.selection) {
      selection.value = prev.selection
      phase.value = prev.phase
      magnifier.visible = false
      nextTick(() => {
        resizeAnnoCanvas()
        scheduleRender()
        measureToolbar()
      })
    } else {
      selection.value = null
      phase.value = 'idle'
      magnifier.visible = false
    }
    return
  }
  editingText.value = null
  previewObject.value = null
  selectedObjectId.value = null
  objects.value = []
  historyStack.value = []
  redoStack.value = []
  phase.value = 'selected'
  magnifier.visible = false
  nextTick(() => {
    resizeAnnoCanvas()
    scheduleRender()
    measureToolbar()
  })
}

function selectAll() {
  if (!imgReady.value) return
  stopWindowDrag()
  editingText.value = null
  previewObject.value = null
  selectedObjectId.value = null
  objects.value = []
  historyStack.value = []
  redoStack.value = []
  selection.value = { x: 0, y: 0, w: viewport.w, h: viewport.h }
  phase.value = 'selected'
  magnifier.visible = false
  nextTick(() => {
    resizeAnnoCanvas()
    scheduleRender()
    measureToolbar()
  })
}

function onRootMouseMove(e) {
  if (isExporting.value) return
  if (phase.value === 'selected' || selectionDragActive) return
  if (e.target && e.target.closest && e.target.closest('.capture-toolbar')) return
  updateMagnifier(e)
}

function onRootDblClick(e) {
  if (e.target && e.target.closest && e.target.closest('.capture-toolbar, .text-editor')) return
  if (phase.value === 'selected' && activeTool.value === 'pointer' && !editingText.value && !isExporting.value) {
    performAction('copy')
  }
}

function onContextMenu(e) {
  if (e && e.preventDefault) e.preventDefault()
  if (isExporting.value) return
  if (editingText.value) {
    cancelText()
    return
  }
  cancelAll()
}

function onSelectionMouseDown(e) {
  if (phase.value !== 'selected' || isExporting.value) return
  if (e.button === 1) {
    e.preventDefault()
    performAction('pin')
    return
  }
  if (e.button !== 0) return
  e.preventDefault()
  if (!imgReady.value) return
  if (editingText.value) {
    commitText()
    return
  }
  const p = clampPointToSelection(toPhysicalPoint(e))
  const tool = activeTool.value
  if (tool === 'pointer') {
    const hit = hitTestObjects(p)
    if (hit) {
      selectedObjectId.value = hit.id
      startObjectDrag(hit, e)
    } else {
      selectedObjectId.value = null
      scheduleRender()
    }
    return
  }
  if (tool === 'text') {
    startTextEdit(p)
    return
  }
  if (tool === 'number') {
    addNumberObject(p)
    return
  }
  if (SHAPE_TOOLS.includes(tool) || tool === 'pen' || tool === 'mosaicBrush') {
    selectedObjectId.value = null
    startDrawing(tool, p)
  }
}

function nudgeSelection(key, stepCss) {
  if (phase.value !== 'selected' || !selection.value) return
  const s = selection.value
  const step = stepCss
  let x = s.x
  let y = s.y
  if (key === 'ArrowLeft') x -= step
  else if (key === 'ArrowRight') x += step
  else if (key === 'ArrowUp') y -= step
  else if (key === 'ArrowDown') y += step
  x = clamp(x, 0, Math.max(0, viewport.w - s.w))
  y = clamp(y, 0, Math.max(0, viewport.h - s.h))
  if (x === s.x && y === s.y) return
  selection.value = { x, y, w: s.w, h: s.h }
  nextTick(() => {
    resizeAnnoCanvas()
    scheduleRender()
  })
}

function nudgeSelectedObject(key, stepCss) {
  const id = selectedObjectId.value
  if (!id) return
  const step = stepCss * (pxRatio.value || 1)
  let dx = 0
  let dy = 0
  if (key === 'ArrowLeft') dx = -step
  else if (key === 'ArrowRight') dx = step
  else if (key === 'ArrowUp') dy = -step
  else if (key === 'ArrowDown') dy = step
  if (!dx && !dy) return
  const before = snapshotObjects()
  objects.value = objects.value.map(obj => {
    if (obj.id !== id) return obj
    const clone = JSON.parse(JSON.stringify(obj))
    translateObject(clone, dx, dy)
    return clone
  })
  pushHistory(before)
  scheduleRender()
}

function onKeyDown(e) {
  if (!imgReady.value) {
    if (e.key === 'Escape') {
      e.preventDefault()
      cancelAll()
    }
    return
  }
  if (isExporting.value) return
  if (editingText.value) {
    if (e.key === 'Escape') {
      e.preventDefault()
      cancelText()
      return
    }
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
      e.preventDefault()
      commitText()
      return
    }
    return
  }
  const key = e.key
  const lower = key.length === 1 ? key.toLowerCase() : key
  if (key === 'Escape') {
    e.preventDefault()
    cancelAll()
    return
  }
  if (key === 'Enter') {
    if (phase.value === 'selected') {
      e.preventDefault()
      performAction('copy')
    }
    return
  }
  if (e.ctrlKey || e.metaKey) {
    if (lower === 'w') {
      e.preventDefault()
      cancelAll()
      return
    }
    if (lower === 'r') {
      e.preventDefault()
      return
    }
    if (lower === 'c') {
      e.preventDefault()
      if (phase.value === 'selected') performAction('copy')
    } else if (lower === 's') {
      e.preventDefault()
      if (phase.value === 'selected') performAction('save')
    } else if (lower === 't') {
      e.preventDefault()
      if (phase.value === 'selected') performAction('pin')
    } else if (lower === 'z') {
      e.preventDefault()
      if (e.shiftKey) redo()
      else undo()
    } else if (lower === 'y') {
      e.preventDefault()
      redo()
    } else if (lower === 'a') {
      e.preventDefault()
      selectAll()
    }
    return
  }
  if (e.altKey) return
  if (key === 'Delete' || key === 'Backspace') {
    e.preventDefault()
    if (selectedObjectId.value) deleteSelectedObject()
    return
  }
  if (key.startsWith('Arrow')) {
    if (phase.value !== 'selected') return
    e.preventDefault()
    const step = e.shiftKey ? 10 : 1
    if (selectedObjectId.value) nudgeSelectedObject(key, step)
    else nudgeSelection(key, step)
    return
  }
  const tool = TOOLS.find(t => t.key.toLowerCase() === lower)
  if (tool) {
    e.preventDefault()
    setTool(tool.id)
  }
}

async function buildExportBlob() {
  const img = snapshotImg.value
  const { srcX, srcY, physW, physH } = getSelectionPhysical()
  const canvas = document.createElement('canvas')
  canvas.width = physW
  canvas.height = physH
  const ctx = canvas.getContext('2d')
  ctx.drawImage(img, srcX, srcY, physW, physH, 0, 0, physW, physH)
  const env = {
    snapshotImg: img,
    selPhysX: srcX,
    selPhysY: srcY,
    selWidth: physW,
    selHeight: physH,
    mosaicCanvas: document.createElement('canvas')
  }
  objects.value.forEach(obj => drawObject(ctx, obj, env))
  const blob = await new Promise((resolve, reject) => {
    canvas.toBlob(b => (b ? resolve(b) : reject(new Error('生成图片失败'))), 'image/png')
  })
  return { blob, width: physW, height: physH }
}

async function performAction(action) {
  if (phase.value !== 'selected' || !selection.value || isExporting.value) return
  if (editingText.value) {
    commitText()
    return
  }
  stopWindowDrag()
  isExporting.value = true
  busyText.value = action === 'save' ? '请选择保存位置...' : '正在处理...'
  try {
    const { blob, width, height } = await buildExportBlob()
    const buffer = await blob.arrayBuffer()
    const imagePath = window.captureApi.writeResultImage(new Uint8Array(buffer))
    const s = selection.value
    const bounds = meta.displayBounds || { x: 0, y: 0 }
    actionDispatched = true
    window.captureApi.send('devclaw-screenshot:complete', {
      overlayId: meta.overlayId,
      action,
      imagePath,
      width,
      height,
      pinX: Math.round((bounds.x || 0) + s.x),
      pinY: Math.round((bounds.y || 0) + s.y)
    })
  } catch (err) {
    isExporting.value = false
    showToast('导出失败：' + (err && err.message ? err.message : err))
  }
}

function onSaveResult(res) {
  if (!res) return
  isExporting.value = false
  if (res.success) return
  if (res.canceled) return
  showToast('保存失败：' + (res.error || '未知错误'))
}

function cancelAll() {
  if (isExporting.value) return
  stopWindowDrag()
  editingText.value = null
  magnifier.visible = false
  actionDispatched = true
  try {
    window.captureApi.send('devclaw-screenshot:cancel', { overlayId: meta.overlayId })
  } catch (e) {
    try {
      window.close()
    } catch (err) {}
  }
}

function onBeforeUnload() {
  if (actionDispatched) return
  try {
    window.captureApi.send('devclaw-screenshot:cancel', { overlayId: meta.overlayId })
  } catch (e) {}
}

function notifyReady() {
  if (readySent.value) return
  readySent.value = true
  try {
    window.captureApi.send('devclaw-screenshot:ready', { overlayId: meta.overlayId })
  } catch (e) {}
}

function handleInit(payload) {
  if (!payload) return
  if (payload.resetOnly) {
    stopWindowDrag()
    selectionDragActive = false
    snapshotSrc.value = ''
    selection.value = null
    objects.value = []
    historyStack.value = []
    redoStack.value = []
    phase.value = 'idle'
    editingText.value = null
    previewObject.value = null
    selectedObjectId.value = null
    magnifier.visible = false
    imgReady.value = false
    isExporting.value = false
    return
  }
  if (!payload.dataUrl) return
  const nextSessionId = payload.sessionId || ''
  if (nextSessionId && nextSessionId === meta.sessionId) return
  stopWindowDrag()
  selectionDragActive = false
  actionDispatched = false
  readySent.value = false
  if (toastTimer) {
    clearTimeout(toastTimer)
    toastTimer = null
  }
  toastMsg.value = ''
  editingText.value = null
  previewObject.value = null
  selectedObjectId.value = null
  objects.value = []
  historyStack.value = []
  redoStack.value = []
  phase.value = 'idle'
  selection.value = null
  isExporting.value = false
  imgReady.value = false
  magnifier.visible = false
  toolbarSize.w = 0
  toolbarSize.h = 0
  meta.overlayId = payload.overlayId || ''
  meta.sessionId = nextSessionId
  meta.displayId = payload.displayId
  meta.displayBounds = payload.displayBounds || { x: 0, y: 0, width: window.innerWidth, height: window.innerHeight }
  meta.scaleFactor = payload.scaleFactor || 1
  meta.isPrimary = !!payload.isPrimary
  meta.cursorScreen = payload.cursorScreen || null
  snapshotSrc.value = ''
  nextTick(() => {
    imgKey.value += 1
    snapshotSrc.value = payload.dataUrl
  })
}

function onSnapshotLoad(e) {
  const img = snapshotImg.value || (e && e.target)
  if (!img || !img.naturalWidth) return
  updateViewport()
  pxRatio.value = img.naturalWidth / Math.max(1, viewport.w)
  imgReady.value = true
  nextTick(() => {
    if (selection.value) {
      resizeAnnoCanvas()
      scheduleRender()
    }
    if (meta.cursorScreen && meta.isPrimary) {
      const cx = clamp(meta.cursorScreen.x - (meta.displayBounds.x || 0), 0, Math.max(0, viewport.w - 1))
      const cy = clamp(meta.cursorScreen.y - (meta.displayBounds.y || 0), 0, Math.max(0, viewport.h - 1))
      magnifier.cursorX = cx
      magnifier.cursorY = cy
      magnifier.visible = true
      drawMagnifier(cx, cy)
    }
    notifyReady()
  })
}

function onSnapshotError() {
  if (!snapshotSrc.value) return
  imgReady.value = true
  showToast('加载屏幕画面失败')
  notifyReady()
}

function onResize() {
  updateViewport()
}

function onWindowKeyDownCapture(e) {
  onKeyDown(e)
}

onMounted(() => {
  updateViewport()
  window.addEventListener('keydown', onWindowKeyDownCapture, true)
  window.addEventListener('resize', onResize)
  window.addEventListener('beforeunload', onBeforeUnload)
  if (window.captureApi) {
    if (typeof window.captureApi.onInit === 'function') window.captureApi.onInit(handleInit)
    if (typeof window.captureApi.onSaveResult === 'function') window.captureApi.onSaveResult(onSaveResult)
    try {
      const params = new URLSearchParams(window.location.search || '')
      const overlayId = params.get('overlayId') || ''
      if (overlayId) window.captureApi.send('devclaw-screenshot:hello', { overlayId })
    } catch (e) {}
  }
})

onBeforeUnmount(() => {
  stopWindowDrag()
  if (toastTimer) clearTimeout(toastTimer)
  window.removeEventListener('keydown', onWindowKeyDownCapture, true)
  window.removeEventListener('resize', onResize)
  window.removeEventListener('beforeunload', onBeforeUnload)
})

watch([phase, selectedObjectId, () => (editingText.value ? 1 : 0)], () => {
  measureToolbar()
}, { flush: 'post' })

watch(selectedObjectId, () => {
  scheduleRender()
})
</script>
