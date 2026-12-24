// 截图标注绘制与几何工具（坐标统一使用截图物理像素，原点为选区左上角）

let measureCanvas = null
let fallbackMosaicCanvas = null
let fallbackMosaicMaskCanvas = null

function getMeasureCtx() {
  if (!measureCanvas) measureCanvas = document.createElement('canvas')
  return measureCanvas.getContext('2d')
}

export function textFont(fontSize) {
  return `${Math.max(8, Math.round(fontSize || 20))}px "Microsoft YaHei", "PingFang SC", "Segoe UI", sans-serif`
}

export function measureTextObject(text, fontSize) {
  const ctx = getMeasureCtx()
  const size = Math.max(8, fontSize || 20)
  ctx.font = textFont(size)
  const lines = String(text || '').split('\n')
  let width = 0
  lines.forEach(line => {
    width = Math.max(width, ctx.measureText(line).width)
  })
  return { width, height: Math.max(1, lines.length) * size * 1.28 }
}

export function getNumberRadius(obj) {
  const fontSize = Math.max(10, (obj.style && obj.style.fontSize) || 20)
  const lw = Math.max(1, (obj.style && obj.style.lineWidth) || 3)
  return Math.max(fontSize * 0.72, lw * 3)
}

export function normalizeRect(x1, y1, x2, y2) {
  return {
    x: Math.min(x1, x2),
    y: Math.min(y1, y2),
    w: Math.abs(x2 - x1),
    h: Math.abs(y2 - y1)
  }
}

export function drawObject(ctx, obj, env) {
  if (!obj) return
  const style = obj.style || {}
  const color = style.color || '#f5222d'
  const lw = Math.max(1, style.lineWidth || 3)
  ctx.save()
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  ctx.strokeStyle = color
  ctx.fillStyle = color
  ctx.lineWidth = lw

  switch (obj.type) {
    case 'rect': {
      const x = Math.min(obj.x, obj.x + obj.w)
      const y = Math.min(obj.y, obj.y + obj.h)
      ctx.strokeRect(x, y, Math.abs(obj.w), Math.abs(obj.h))
      break
    }
    case 'ellipse': {
      const cx = obj.x + obj.w / 2
      const cy = obj.y + obj.h / 2
      const rx = Math.max(Math.abs(obj.w) / 2, 0.5)
      const ry = Math.max(Math.abs(obj.h) / 2, 0.5)
      ctx.beginPath()
      ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2)
      ctx.stroke()
      break
    }
    case 'line':
    case 'arrow': {
      ctx.beginPath()
      ctx.moveTo(obj.x1, obj.y1)
      ctx.lineTo(obj.x2, obj.y2)
      ctx.stroke()
      if (obj.type === 'arrow') {
        const angle = Math.atan2(obj.y2 - obj.y1, obj.x2 - obj.x1)
        const headLen = Math.max(lw * 4.2, 12)
        const a1 = angle + Math.PI * 0.82
        const a2 = angle - Math.PI * 0.82
        ctx.beginPath()
        ctx.moveTo(obj.x2, obj.y2)
        ctx.lineTo(obj.x2 + headLen * Math.cos(a1), obj.y2 + headLen * Math.sin(a1))
        ctx.lineTo(obj.x2 + headLen * Math.cos(a2), obj.y2 + headLen * Math.sin(a2))
        ctx.closePath()
        ctx.fill()
      }
      break
    }
    case 'pen': {
      const pts = obj.points || []
      if (!pts.length) break
      if (pts.length === 1) {
        ctx.beginPath()
        ctx.arc(pts[0].x, pts[0].y, Math.max(lw / 2, 0.5), 0, Math.PI * 2)
        ctx.fill()
        break
      }
      ctx.beginPath()
      ctx.moveTo(pts[0].x, pts[0].y)
      for (let i = 1; i < pts.length - 1; i++) {
        const mx = (pts[i].x + pts[i + 1].x) / 2
        const my = (pts[i].y + pts[i + 1].y) / 2
        ctx.quadraticCurveTo(pts[i].x, pts[i].y, mx, my)
      }
      const last = pts[pts.length - 1]
      ctx.lineTo(last.x, last.y)
      ctx.stroke()
      break
    }
    case 'text': {
      const fontSize = Math.max(8, style.fontSize || 20)
      ctx.font = textFont(fontSize)
      ctx.textBaseline = 'top'
      ctx.fillStyle = color
      const lines = String(obj.text || '').split('\n')
      const lineHeight = fontSize * 1.28
      lines.forEach((line, index) => {
        ctx.fillText(line, obj.x, obj.y + index * lineHeight)
      })
      break
    }
    case 'number': {
      const fontSize = Math.max(10, style.fontSize || 20)
      const radius = getNumberRadius(obj)
      ctx.beginPath()
      ctx.arc(obj.x, obj.y, radius, 0, Math.PI * 2)
      ctx.fillStyle = color
      ctx.fill()
      ctx.fillStyle = '#ffffff'
      ctx.font = `bold ${Math.round(fontSize * 0.92)}px "Microsoft YaHei", "PingFang SC", sans-serif`
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText(String(obj.number), obj.x, obj.y + fontSize * 0.04)
      break
    }
    case 'mosaic': {
      if (!env || !env.snapshotImg) break
      const x = Math.min(obj.x, obj.x + obj.w)
      const y = Math.min(obj.y, obj.y + obj.h)
      const w = Math.abs(obj.w)
      const h = Math.abs(obj.h)
      if (w < 1 || h < 1) break
      const block = Math.max(4, obj.blockSize || 10)
      const smallW = Math.max(1, Math.ceil(w / block))
      const smallH = Math.max(1, Math.ceil(h / block))
      const tmp = env.mosaicCanvas || fallbackMosaicCanvas || (fallbackMosaicCanvas = document.createElement('canvas'))
      tmp.width = smallW
      tmp.height = smallH
      const tctx = tmp.getContext('2d')
      tctx.imageSmoothingEnabled = true
      try {
        tctx.drawImage(
          env.snapshotImg,
          Math.round((env.selPhysX || 0) + x),
          Math.round((env.selPhysY || 0) + y),
          w,
          h,
          0,
          0,
          smallW,
          smallH
        )
      } catch (e) {
        break
      }
      ctx.save()
      ctx.imageSmoothingEnabled = false
      ctx.drawImage(tmp, 0, 0, smallW, smallH, x, y, w, h)
      ctx.restore()
      break
    }
    case 'mosaicBrush': {
      if (!env || !env.snapshotImg) break
      const pts = obj.points || []
      if (!pts.length) break
      const radius = Math.max(1, (obj.brushSize || 20) / 2)
      const block = Math.max(4, obj.blockSize || 10)
      let minX = pts[0].x - radius
      let maxX = pts[0].x + radius
      let minY = pts[0].y - radius
      let maxY = pts[0].y + radius
      for (let i = 1; i < pts.length; i++) {
        const p = pts[i]
        if (p.x - radius < minX) minX = p.x - radius
        if (p.x + radius > maxX) maxX = p.x + radius
        if (p.y - radius < minY) minY = p.y - radius
        if (p.y + radius > maxY) maxY = p.y + radius
      }
      const gx0 = Math.max(0, Math.floor(minX / block) * block)
      const gy0 = Math.max(0, Math.floor(minY / block) * block)
      const gx1 = Math.ceil(maxX / block) * block
      const gy1 = Math.ceil(maxY / block) * block
      const w = gx1 - gx0
      const h = gy1 - gy0
      if (w < 1 || h < 1) break
      const smallW = Math.max(1, Math.ceil(w / block))
      const smallH = Math.max(1, Math.ceil(h / block))
      const pix = env.mosaicCanvas || fallbackMosaicCanvas || (fallbackMosaicCanvas = document.createElement('canvas'))
      pix.width = smallW
      pix.height = smallH
      const pctx = pix.getContext('2d')
      pctx.imageSmoothingEnabled = true
      try {
        pctx.drawImage(
          env.snapshotImg,
          Math.round((env.selPhysX || 0) + gx0),
          Math.round((env.selPhysY || 0) + gy0),
          w,
          h,
          0,
          0,
          smallW,
          smallH
        )
      } catch (e) {
        break
      }
      const mask = env.mosaicMaskCanvas || fallbackMosaicMaskCanvas || (fallbackMosaicMaskCanvas = document.createElement('canvas'))
      mask.width = w
      mask.height = h
      const mctx = mask.getContext('2d')
      mctx.imageSmoothingEnabled = false
      mctx.drawImage(pix, 0, 0, smallW, smallH, 0, 0, w, h)
      mctx.globalCompositeOperation = 'destination-in'
      mctx.fillStyle = '#000000'
      mctx.strokeStyle = '#000000'
      mctx.lineWidth = radius * 2
      mctx.lineCap = 'round'
      mctx.lineJoin = 'round'
      mctx.beginPath()
      if (pts.length === 1) {
        mctx.arc(pts[0].x - gx0, pts[0].y - gy0, radius, 0, Math.PI * 2)
        mctx.fill()
      } else {
        mctx.moveTo(pts[0].x - gx0, pts[0].y - gy0)
        for (let i = 1; i < pts.length; i++) {
          mctx.lineTo(pts[i].x - gx0, pts[i].y - gy0)
        }
        mctx.stroke()
      }
      mctx.globalCompositeOperation = 'source-over'
      ctx.save()
      ctx.imageSmoothingEnabled = false
      ctx.drawImage(mask, 0, 0, w, h, gx0, gy0, w, h)
      ctx.restore()
      break
    }
    case 'highlight': {
      const x = Math.min(obj.x, obj.x + obj.w)
      const y = Math.min(obj.y, obj.y + obj.h)
      const w = Math.abs(obj.w)
      const h = Math.abs(obj.h)
      ctx.save()
      ctx.globalAlpha = 0.36
      ctx.fillStyle = color
      ctx.fillRect(x, y, w, h)
      ctx.restore()
      break
    }
    case 'spotlight': {
      const x = Math.min(obj.x, obj.x + obj.w)
      const y = Math.min(obj.y, obj.y + obj.h)
      const w = Math.abs(obj.w)
      const h = Math.abs(obj.h)
      const selW = (env && env.selWidth) || ctx.canvas.width
      const selH = (env && env.selHeight) || ctx.canvas.height
      ctx.save()
      ctx.fillStyle = 'rgba(0, 0, 0, 0.55)'
      ctx.beginPath()
      ctx.rect(0, 0, selW, selH)
      ctx.ellipse(x + w / 2, y + h / 2, Math.max(w / 2, 0.5), Math.max(h / 2, 0.5), 0, 0, Math.PI * 2)
      ctx.fill('evenodd')
      ctx.restore()
      break
    }
    default:
      break
  }
  ctx.restore()
}

export function getObjectBounds(obj) {
  if (!obj) return { x: 0, y: 0, w: 0, h: 0 }
  const style = obj.style || {}
  const lw = Math.max(1, style.lineWidth || 3)
  switch (obj.type) {
    case 'rect':
    case 'ellipse':
    case 'mosaic':
    case 'highlight':
    case 'spotlight':
      return {
        x: Math.min(obj.x, obj.x + obj.w),
        y: Math.min(obj.y, obj.y + obj.h),
        w: Math.abs(obj.w),
        h: Math.abs(obj.h)
      }
    case 'line':
    case 'arrow': {
      const minX = Math.min(obj.x1, obj.x2) - lw / 2
      const minY = Math.min(obj.y1, obj.y2) - lw / 2
      const maxX = Math.max(obj.x1, obj.x2) + lw / 2
      const maxY = Math.max(obj.y1, obj.y2) + lw / 2
      return { x: minX, y: minY, w: maxX - minX, h: maxY - minY }
    }
    case 'pen':
    case 'mosaicBrush': {
      const pts = obj.points || []
      if (!pts.length) return { x: 0, y: 0, w: 0, h: 0 }
      const pad = obj.type === 'mosaicBrush' ? Math.max(1, (obj.brushSize || 20) / 2) : lw
      let minX = Infinity
      let minY = Infinity
      let maxX = -Infinity
      let maxY = -Infinity
      pts.forEach(p => {
        if (p.x < minX) minX = p.x
        if (p.y < minY) minY = p.y
        if (p.x > maxX) maxX = p.x
        if (p.y > maxY) maxY = p.y
      })
      return {
        x: minX - pad,
        y: minY - pad,
        w: maxX - minX + pad * 2,
        h: maxY - minY + pad * 2
      }
    }
    case 'text': {
      const fontSize = Math.max(8, style.fontSize || 20)
      const m = measureTextObject(obj.text, fontSize)
      return { x: obj.x, y: obj.y, w: m.width, h: m.height }
    }
    case 'number': {
      const r = getNumberRadius(obj)
      return { x: obj.x - r, y: obj.y - r, w: r * 2, h: r * 2 }
    }
    default:
      return { x: 0, y: 0, w: 0, h: 0 }
  }
}

function distanceToSegment(px, py, x1, y1, x2, y2) {
  const dx = x2 - x1
  const dy = y2 - y1
  const lenSq = dx * dx + dy * dy
  if (lenSq === 0) return Math.hypot(px - x1, py - y1)
  let t = ((px - x1) * dx + (py - y1) * dy) / lenSq
  t = Math.max(0, Math.min(1, t))
  const cx = x1 + t * dx
  const cy = y1 + t * dy
  return Math.hypot(px - cx, py - cy)
}

export function hitTestObject(obj, px, py) {
  if (!obj) return false
  const bounds = getObjectBounds(obj)
  const pad = 6
  if (px < bounds.x - pad || py < bounds.y - pad || px > bounds.x + bounds.w + pad || py > bounds.y + bounds.h + pad) {
    return false
  }
  const style = obj.style || {}
  const lw = Math.max(1, style.lineWidth || 3)
  switch (obj.type) {
    case 'line':
    case 'arrow':
      return distanceToSegment(px, py, obj.x1, obj.y1, obj.x2, obj.y2) <= Math.max(lw * 1.6, 8)
    case 'pen': {
      const pts = obj.points || []
      if (pts.length === 1) return Math.hypot(px - pts[0].x, py - pts[0].y) <= Math.max(lw, 8)
      for (let i = 0; i < pts.length - 1; i++) {
        if (distanceToSegment(px, py, pts[i].x, pts[i].y, pts[i + 1].x, pts[i + 1].y) <= Math.max(lw * 1.4, 8)) {
          return true
        }
      }
      return false
    }
    case 'mosaicBrush': {
      const pts = obj.points || []
      const radius = Math.max(1, (obj.brushSize || 20) / 2)
      if (!pts.length) return false
      if (pts.length === 1) return Math.hypot(px - pts[0].x, py - pts[0].y) <= Math.max(radius, 8)
      for (let i = 0; i < pts.length - 1; i++) {
        if (distanceToSegment(px, py, pts[i].x, pts[i].y, pts[i + 1].x, pts[i + 1].y) <= Math.max(radius + 2, 8)) {
          return true
        }
      }
      return false
    }
    case 'ellipse': {
      const rx = Math.max(Math.abs(obj.w) / 2, 1)
      const ry = Math.max(Math.abs(obj.h) / 2, 1)
      const cx = obj.x + obj.w / 2
      const cy = obj.y + obj.h / 2
      const inside = ((px - cx) * (px - cx)) / (rx * rx) + ((py - cy) * (py - cy)) / (ry * ry) <= 1.05
      return inside
    }
    case 'number': {
      const r = getNumberRadius(obj)
      return Math.hypot(px - obj.x, py - obj.y) <= r + 4
    }
    default:
      return true
  }
}

export function translateObject(obj, dx, dy) {
  if (!obj || (!dx && !dy)) return
  switch (obj.type) {
    case 'rect':
    case 'ellipse':
    case 'mosaic':
    case 'highlight':
    case 'spotlight':
    case 'text':
    case 'number':
      obj.x += dx
      obj.y += dy
      break
    case 'line':
    case 'arrow':
      obj.x1 += dx
      obj.y1 += dy
      obj.x2 += dx
      obj.y2 += dy
      break
    case 'pen':
    case 'mosaicBrush':
      if (Array.isArray(obj.points)) {
        obj.points.forEach(p => {
          p.x += dx
          p.y += dy
        })
      }
      break
    default:
      break
  }
}
