// 截图选区/标注窗口（自定义窗口）preload 桥接
const fs = require('fs')
const os = require('os')
const path = require('path')
const crypto = require('crypto')
const { ipcRenderer } = require('electron')

let initHandler = null
const pendingInits = []
let saveResultHandler = null
const pendingSaveResults = []

ipcRenderer.on('devclaw-capture:init', (event, payload) => {
  if (initHandler) {
    try { initHandler(payload) } catch (e) {}
  } else {
    pendingInits.push(payload)
  }
})

ipcRenderer.on('devclaw-capture:save-result', (event, payload) => {
  if (saveResultHandler) {
    try { saveResultHandler(payload) } catch (e) {}
  } else {
    pendingSaveResults.push(payload)
  }
})

function writeResultImage(data) {
  const dir = path.join(os.tmpdir(), 'devclaw-screenshot')
  fs.mkdirSync(dir, { recursive: true })
  const filePath = path.join(dir, 'result-' + Date.now().toString(36) + '-' + crypto.randomBytes(4).toString('hex') + '.png')
  let buffer
  if (typeof data === 'string') {
    const base64 = data.indexOf(',') !== -1 ? data.slice(data.indexOf(',') + 1) : data
    buffer = Buffer.from(base64, 'base64')
  } else if (Buffer.isBuffer(data)) {
    buffer = data
  } else if (data instanceof ArrayBuffer) {
    buffer = Buffer.from(new Uint8Array(data))
  } else if (ArrayBuffer.isView(data)) {
    buffer = Buffer.from(data.buffer, data.byteOffset, data.byteLength)
  } else {
    throw new Error('无效的图片数据')
  }
  fs.writeFileSync(filePath, buffer)
  return filePath
}

window.captureApi = {
  onInit(handler) {
    initHandler = handler
    if (pendingInits.length) {
      const list = pendingInits.splice(0)
      list.forEach(payload => {
        try { handler(payload) } catch (e) {}
      })
    }
  },
  onSaveResult(handler) {
    saveResultHandler = handler
    if (pendingSaveResults.length) {
      const list = pendingSaveResults.splice(0)
      list.forEach(payload => {
        try { handler(payload) } catch (e) {}
      })
    }
  },
  writeResultImage,
  send(channel, payload) {
    try {
      utools.sendToParent(channel, payload)
    } catch (e) {}
  }
}
