<template>
  <div v-if="initialized && menuMode" class="pin-root menu-mode">
    <button
      v-for="item in menuItems"
      :key="item.action"
      class="pin-menu-item"
      :class="{ danger: item.danger }"
      @click="onMenuClick(item.action)"
    >
      <component :is="item.icon" :size="13" />
      <span>{{ item.label }}</span>
    </button>
  </div>

  <div
    v-else-if="initialized"
    ref="rootRef"
    class="pin-root"
    :class="{ dragging }"
    tabindex="0"
    @mousedown="onMouseDown"
    @wheel.prevent="onWheel"
    @contextmenu.prevent="onContextMenu"
  >
    <template v-if="type === 'image'">
      <img
        class="pin-image"
        :src="imgSrc"
        :style="imageStyle"
        alt=""
        draggable="false"
        @load="onImageLoad"
        @error="onImageError"
      />
    </template>

    <template v-if="type === 'text' && ready">
      <div class="pin-text-card" :style="textCardStyle">{{ text }}</div>
      <div ref="measureRef" class="pin-text-card pin-text-measure" :style="measureStyle">{{ text }}</div>
    </template>

    <div v-if="toastMsg" class="pin-toast">{{ toastMsg }}</div>
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted, onBeforeUnmount, nextTick } from 'vue'
import {
  Copy as CopyIcon,
  Save as SaveIcon,
  RotateCcw as RotateCcwIcon,
  X as XIcon
} from 'lucide-vue-next'

const clamp = (v, min, max) => Math.min(max, Math.max(min, v))

const initialized = ref(false)
const menuMode = ref(false)
const menuId = ref('')
const initType = ref('image')
const pinId = ref('')
const type = ref('image')
const imgSrc = ref('')
const text = ref('')
const ready = ref(false)

const initMeta = reactive({ displayScaleFactor: 1, maxWidth: 1920, maxHeight: 1080 })
const imgNatural = reactive({ w: 0, h: 0 })
const baseScale = ref(1)
const zoom = ref(1)
const dispW = ref(0)
const dispH = ref(0)
const fontSize = ref(16)
const cardW = ref(0)
const cardH = ref(0)

const pos = reactive({ x: 0, y: 0 })
const dragging = ref(false)
const toastMsg = ref('')
const rootRef = ref(null)
const measureRef = ref(null)

let toastTimer = null
let dragState = null
let textZoomBusy = false
let menuCanBlurClose = false
let menuBlurTimer = null
let readySent = false
let textInitTimer = null

const imageStyle = computed(() => ({
  width: Math.max(1, Math.round(dispW.value)) + 'px',
  height: Math.max(1, Math.round(dispH.value)) + 'px'
}))

const textCardStyle = computed(() => ({
  width: Math.max(24, Math.round(cardW.value)) + 'px',
  height: Math.max(24, Math.round(cardH.value)) + 'px',
  fontSize: fontSize.value + 'px'
}))

const measureStyle = computed(() => ({
  fontSize: fontSize.value + 'px',
  maxWidth: Math.round(textMaxWidth()) + 'px'
}))

const menuItems = computed(() => {
  const isImage = initType.value === 'image'
  const items = [
    { action: 'copy', label: isImage ? '复制图片' : '复制文本', icon: CopyIcon, danger: false },
    { action: 'save', label: isImage ? '另存为图片' : '另存为文本', icon: SaveIcon, danger: false }
  ]
  if (isImage) {
    items.push({ action: 'reset', label: '恢复默认大小', icon: RotateCcwIcon, danger: false })
  }
  items.push({ action: 'close', label: '关闭贴图', icon: XIcon, danger: true })
  return items
})

function send(channel, payload) {
  try {
    if (window.pinApi && typeof window.pinApi.send === 'function') {
      window.pinApi.send(channel, payload)
    }
  } catch (e) {}
}

function showToast(message) {
  toastMsg.value = message
  if (toastTimer) clearTimeout(toastTimer)
  toastTimer = setTimeout(() => {
    toastMsg.value = ''
    toastTimer = null
  }, 1400)
}

function textMaxWidth() {
  const limit = initMeta.maxWidth || 520
  return Math.min(520 * zoom.value, limit)
}

function measureTextCard() {
  return new Promise(resolve => {
    nextTick(() => {
      const el = measureRef.value
      if (!el) {
        resolve({ width: 200, height: 60 })
        return
      }
      const rect = el.getBoundingClientRect()
      resolve({
        width: Math.max(24, Math.ceil(rect.width)),
        height: Math.max(24, Math.ceil(rect.height))
      })
    })
  })
}

function focusRoot() {
  nextTick(() => {
    try {
      if (rootRef.value) rootRef.value.focus()
    } catch (e) {}
  })
}

function sendReady(width, height) {
  if (readySent) return
  readySent = true
  send('devclaw-pin:ready', { pinId: pinId.value, width, height })
}

function onImageLoad(e) {
  const img = e.target
  if (!img || !img.naturalWidth || !img.naturalHeight) return
  imgNatural.w = img.naturalWidth
  imgNatural.h = img.naturalHeight
  const sf = initMeta.displayScaleFactor || 1
  const maxW = initMeta.maxWidth || imgNatural.w / sf
  const maxH = initMeta.maxHeight || imgNatural.h / sf
  let fit = Math.min(1 / sf, maxW / imgNatural.w, maxH / imgNatural.h)
  if (!Number.isFinite(fit) || fit <= 0) fit = 1
  baseScale.value = fit
  zoom.value = 1
  dispW.value = Math.max(16, Math.round(imgNatural.w * fit))
  dispH.value = Math.max(16, Math.round(imgNatural.h * fit))
  ready.value = true
  sendReady(dispW.value, dispH.value)
  focusRoot()
}

function onImageError() {
  showToast('图片加载失败')
  sendReady(200, 100)
}

async function initTextPin() {
  type.value = 'text'
  ready.value = true
  zoom.value = 1
  fontSize.value = 16
  await nextTick()
  const size = await measureTextCard()
  cardW.value = size.width
  cardH.value = size.height
  sendReady(size.width, size.height)
  focusRoot()
}

async function applyTextZoom() {
  fontSize.value = Math.round(16 * zoom.value * 10) / 10
  await nextTick()
  const size = await measureTextCard()
  cardW.value = size.width
  cardH.value = size.height
  send('devclaw-pin:resize', { pinId: pinId.value, width: size.width, height: size.height })
}

function onWheel(e) {
  if (menuMode.value) return
  const deltaY = e.deltaY
  if (!deltaY) return
  const factor = deltaY < 0 ? 1.1 : 1 / 1.1
  if (type.value === 'image') {
    if (!imgNatural.w) return
    const next = clamp(zoom.value * factor, 0.08, 8)
    if (next === zoom.value) return
    zoom.value = next
    const w = Math.max(16, Math.round(imgNatural.w * baseScale.value * zoom.value))
    const h = Math.max(16, Math.round(imgNatural.h * baseScale.value * zoom.value))
    dispW.value = w
    dispH.value = h
    send('devclaw-pin:resize', { pinId: pinId.value, width: w, height: h })
  } else {
    const next = clamp(zoom.value * factor, 0.2, 5)
    if (next === zoom.value) return
    zoom.value = next
    if (textZoomBusy) return
    textZoomBusy = true
    applyTextZoom().finally(() => {
      textZoomBusy = false
    })
  }
}

function onResetZoom() {
  if (menuMode.value) return
  if (type.value === 'image') {
    if (!imgNatural.w) return
    zoom.value = 1
    const w = Math.max(16, Math.round(imgNatural.w * baseScale.value))
    const h = Math.max(16, Math.round(imgNatural.h * baseScale.value))
    dispW.value = w
    dispH.value = h
    send('devclaw-pin:resize', { pinId: pinId.value, width: w, height: h })
  } else {
    zoom.value = 1
    applyTextZoom()
  }
}

function scheduleMove(x, y) {
  send('devclaw-pin:move', { pinId: pinId.value, x, y })
}

function onMouseDown(e) {
  if (menuMode.value) return
  if (e.button !== 0) return
  if (dragState) return
  dragState = {
    startScreenX: e.screenX,
    startScreenY: e.screenY,
    startWinX: pos.x,
    startWinY: pos.y
  }
  dragging.value = true
  window.addEventListener('mousemove', onWindowMouseMove)
  window.addEventListener('mouseup', onWindowMouseUp)
  focusRoot()
}

function onWindowMouseMove(ev) {
  if (!dragState) return
  const nx = Math.round(dragState.startWinX + (ev.screenX - dragState.startScreenX))
  const ny = Math.round(dragState.startWinY + (ev.screenY - dragState.startScreenY))
  if (nx === pos.x && ny === pos.y) return
  pos.x = nx
  pos.y = ny
  scheduleMove(nx, ny)
}

function onWindowMouseUp() {
  if (!dragState) return
  dragState = null
  dragging.value = false
  window.removeEventListener('mousemove', onWindowMouseMove)
  window.removeEventListener('mouseup', onWindowMouseUp)
  scheduleMove(pos.x, pos.y)
}

function nudgePin(dx, dy) {
  pos.x += dx
  pos.y += dy
  send('devclaw-pin:move', { pinId: pinId.value, x: pos.x, y: pos.y })
}

function onContextMenu(e) {
  if (menuMode.value) return
  e.preventDefault()
  send('devclaw-pin:menu', { pinId: pinId.value })
}

function onMenuClick(action) {
  send('devclaw-pinmenu:action', { menuId: menuId.value, pinId: pinId.value, action })
}

function closeMenuWindow() {
  send('devclaw-pinmenu:close', { menuId: menuId.value })
}

function onWindowBlur() {
  if (!menuMode.value || !menuCanBlurClose) return
  closeMenuWindow()
}

function onWindowKeyDown(e) {
  if (!initialized.value) return
  if (menuMode.value) {
    if (e.key === 'Escape') {
      e.preventDefault()
      closeMenuWindow()
    }
    return
  }
  const key = e.key
  if (key === 'Escape') {
    e.preventDefault()
    send('devclaw-pin:action', { pinId: pinId.value, type: 'close' })
    return
  }
  if (e.ctrlKey || e.metaKey) {
    const lower = key.length === 1 ? key.toLowerCase() : key
    if (lower === 'c') {
      e.preventDefault()
      send('devclaw-pin:action', { pinId: pinId.value, type: 'copy' })
    } else if (lower === 's') {
      e.preventDefault()
      send('devclaw-pin:action', { pinId: pinId.value, type: 'save' })
    }
    return
  }
  if (key.startsWith('Arrow')) {
    e.preventDefault()
    const step = e.shiftKey ? 10 : 1
    if (key === 'ArrowLeft') nudgePin(-step, 0)
    else if (key === 'ArrowRight') nudgePin(step, 0)
    else if (key === 'ArrowUp') nudgePin(0, -step)
    else if (key === 'ArrowDown') nudgePin(0, step)
  }
}

function onBeforeUnload() {
  if (!initialized.value || menuMode.value) return
  if (pinId.value) send('devclaw-pin:closed', { pinId: pinId.value })
}

function handleInit(payload) {
  if (!payload) return
  if (initialized.value) return
  initMeta.displayScaleFactor = payload.displayScaleFactor || 1
  initMeta.maxWidth = payload.maxWidth || 1920
  initMeta.maxHeight = payload.maxHeight || 1080
  if (payload.menuMode) {
    menuMode.value = true
    menuId.value = payload.menuId || ''
    pinId.value = payload.pinId || ''
    initType.value = payload.type || 'image'
    initialized.value = true
    if (menuBlurTimer) clearTimeout(menuBlurTimer)
    menuBlurTimer = setTimeout(() => {
      menuCanBlurClose = true
    }, 280)
    return
  }
  pinId.value = payload.pinId || ''
  type.value = payload.type === 'text' ? 'text' : 'image'
  initialized.value = true
  if (type.value === 'image') {
    try {
      imgSrc.value = window.pinApi.readImageAsDataUrl(payload.imagePath)
    } catch (e) {
      showToast('读取贴图失败')
      sendReady(200, 100)
    }
  } else {
    text.value = payload.text || ''
    initTextPin()
  }
}

onMounted(() => {
  window.addEventListener('keydown', onWindowKeyDown)
  window.addEventListener('blur', onWindowBlur)
  window.addEventListener('beforeunload', onBeforeUnload)
  if (window.pinApi) {
    if (typeof window.pinApi.onInit === 'function') window.pinApi.onInit(handleInit)
    if (typeof window.pinApi.onPosition === 'function') {
      window.pinApi.onPosition(payload => {
        if (payload && typeof payload.x === 'number' && typeof payload.y === 'number') {
          pos.x = payload.x
          pos.y = payload.y
        }
      })
    }
    if (typeof window.pinApi.onToast === 'function') {
      window.pinApi.onToast(payload => {
        if (payload && payload.message) showToast(payload.message)
      })
    }
    if (typeof window.pinApi.onResetZoom === 'function') {
      window.pinApi.onResetZoom(() => onResetZoom())
    }
  }
  try {
    const params = new URLSearchParams(window.location.search || '')
    if (params.get('mode') === 'menu') {
      handleInit({
        menuMode: true,
        menuId: params.get('menuId') || '',
        pinId: params.get('pinId') || '',
        type: params.get('type') || 'image'
      })
      nextTick(() => {
        send('devclaw-pinmenu:ready', { menuId: menuId.value })
      })
    } else {
      const pid = params.get('pinId') || ''
      if (pid) send('devclaw-pin:hello', { pinId: pid })
    }
  } catch (e) {}
})

onBeforeUnmount(() => {
  window.removeEventListener('keydown', onWindowKeyDown)
  window.removeEventListener('blur', onWindowBlur)
  window.removeEventListener('beforeunload', onBeforeUnload)
  window.removeEventListener('mousemove', onWindowMouseMove)
  window.removeEventListener('mouseup', onWindowMouseUp)
  if (toastTimer) clearTimeout(toastTimer)
  if (menuBlurTimer) clearTimeout(menuBlurTimer)
  if (textInitTimer) clearTimeout(textInitTimer)
})
</script>
