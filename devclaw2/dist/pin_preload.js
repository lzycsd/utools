// 置顶贴图窗口（自定义窗口）preload 桥接
const fs = require('fs')
const { ipcRenderer } = require('electron')

let initHandler = null
const pendingInits = []
let positionHandler = null
const pendingPositions = []
let toastHandler = null
const pendingToasts = []
let resetZoomHandler = null
const pendingResetZoom = []

ipcRenderer.on('devclaw-pin:init', (event, payload) => {
  if (initHandler) {
    try { initHandler(payload) } catch (e) {}
  } else {
    pendingInits.push(payload)
  }
})

ipcRenderer.on('devclaw-pin:position', (event, payload) => {
  if (positionHandler) {
    try { positionHandler(payload) } catch (e) {}
  } else {
    pendingPositions.push(payload)
  }
})

ipcRenderer.on('devclaw-pin:toast', (event, payload) => {
  if (toastHandler) {
    try { toastHandler(payload) } catch (e) {}
  } else {
    pendingToasts.push(payload)
  }
})

ipcRenderer.on('devclaw-pin:reset-zoom', (event, payload) => {
  if (resetZoomHandler) {
    try { resetZoomHandler(payload) } catch (e) {}
  } else {
    pendingResetZoom.push(payload)
  }
})

function readImageAsDataUrl(imagePath) {
  const buf = fs.readFileSync(imagePath)
  return 'data:image/png;base64,' + buf.toString('base64')
}

window.pinApi = {
  onInit(handler) {
    initHandler = handler
    if (pendingInits.length) {
      const list = pendingInits.splice(0)
      list.forEach(payload => {
        try { handler(payload) } catch (e) {}
      })
    }
  },
  onPosition(handler) {
    positionHandler = handler
    if (pendingPositions.length) {
      const list = pendingPositions.splice(0)
      list.forEach(payload => {
        try { handler(payload) } catch (e) {}
      })
    }
  },
  onToast(handler) {
    toastHandler = handler
    if (pendingToasts.length) {
      const list = pendingToasts.splice(0)
      list.forEach(payload => {
        try { handler(payload) } catch (e) {}
      })
    }
  },
  onResetZoom(handler) {
    resetZoomHandler = handler
    if (pendingResetZoom.length) {
      const list = pendingResetZoom.splice(0)
      list.forEach(payload => {
        try { handler(payload) } catch (e) {}
      })
    }
  },
  readImageAsDataUrl,
  send(channel, payload) {
    try {
      utools.sendToParent(channel, payload)
    } catch (e) {}
  }
}
