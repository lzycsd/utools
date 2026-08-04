export function handleJsonAction(action, input) {
  switch (action) {
    case 'format':
      return JSON.stringify(JSON.parse(input), null, 2)
    case 'minify':
      return JSON.stringify(JSON.parse(input))
    case 'validate':
      JSON.parse(input)
      return { success: true, message: 'JSON 格式正确' }
    case 'escape':
      return input.replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/\n/g, '\\n').replace(/\r/g, '\\r').replace(/\t/g, '\\t')
    case 'unescape':
      return input.replace(/\\n/g, '\n').replace(/\\r/g, '\r').replace(/\\t/g, '\t').replace(/\\"/g, '"').replace(/\\\\/g, '\\')
    case 'toCsv':
      return jsonToCsv(JSON.parse(input))
    case 'fromCsv':
      return JSON.stringify(csvToJson(input), null, 2)
    case 'toXml':
      return jsonToXml(JSON.parse(input))
    case 'fromXml':
      return JSON.stringify(xmlToJson(input), null, 2)
    case 'toYaml':
      return jsonToYaml(JSON.parse(input))
    case 'fromYaml':
      return JSON.stringify(yamlToJson(input), null, 2)
    case 'fromExcel':
      return excelToJson(input)
    case 'toExcel':
      return jsonToExcel(input)
    default:
      return input
  }
}

// ============ JSON 深度对比算法 ============
//
// 输出差异节点树，每节点结构：
//   { type, key, value?, oldValue?, newValue?, children?, valueType?, oldValueType?, newValueType? }
//   type: 'unchanged' | 'added' | 'removed' | 'modified' | 'type-changed'
//
// 对数组使用按索引对比（同索引位置视为同一项），保持顺序稳定。
// 对对象合并所有 key 并按原对象 key 顺序排序（左优先）。

function getType(v) {
  if (v === null) return 'null'
  if (Array.isArray(v)) return 'array'
  return typeof v
}

function compareValues(oldV, newV) {
  const oldT = getType(oldV)
  const newT = getType(newV)
  // 类型不同
  if (oldT !== newT) {
    return {
      type: 'type-changed',
      oldValue: oldV,
      newValue: newV,
      oldValueType: oldT,
      newValueType: newT
    }
  }
  // 基本类型
  if (oldT !== 'object' && oldT !== 'array') {
    if (oldV === newV) return { type: 'unchanged', value: oldV }
    return { type: 'modified', oldValue: oldV, newValue: newV, valueType: oldT }
  }
  // 都是数组
  if (oldT === 'array') {
    const len = Math.max(oldV.length, newV.length)
    const children = []
    let allUnchanged = true
    for (let i = 0; i < len; i++) {
      if (i >= oldV.length) {
        children.push({ type: 'added', key: i, newValue: newV[i], newValueType: getType(newV[i]) })
        allUnchanged = false
      } else if (i >= newV.length) {
        children.push({ type: 'removed', key: i, oldValue: oldV[i], oldValueType: getType(oldV[i]) })
        allUnchanged = false
      } else {
        const child = compareValues(oldV[i], newV[i])
        child.key = i
        children.push(child)
        if (child.type !== 'unchanged') allUnchanged = false
      }
    }
    return { type: allUnchanged ? 'unchanged' : 'modified', valueType: 'array', children }
  }
  // 都是对象
  const keys = new Set([...Object.keys(oldV), ...Object.keys(newV)])
  const children = []
  let allUnchanged = true
  for (const k of keys) {
    const inOld = Object.prototype.hasOwnProperty.call(oldV, k)
    const inNew = Object.prototype.hasOwnProperty.call(newV, k)
    if (!inOld && inNew) {
      children.push({ type: 'added', key: k, newValue: newV[k], newValueType: getType(newV[k]) })
      allUnchanged = false
    } else if (inOld && !inNew) {
      children.push({ type: 'removed', key: k, oldValue: oldV[k], oldValueType: getType(oldV[k]) })
      allUnchanged = false
    } else {
      const child = compareValues(oldV[k], newV[k])
      child.key = k
      children.push(child)
      if (child.type !== 'unchanged') allUnchanged = false
    }
  }
  return { type: allUnchanged ? 'unchanged' : 'modified', valueType: 'object', children }
}

export function diffJson(leftText, rightText) {
  let left, right
  try {
    left = JSON.parse(leftText)
  } catch (e) {
    throw new Error('左侧 JSON 解析失败: ' + e.message)
  }
  try {
    right = JSON.parse(rightText)
  } catch (e) {
    throw new Error('右侧 JSON 解析失败: ' + e.message)
  }
  const root = compareValues(left, right)
  // 根节点没有 key
  root.key = ''
  return root
}

// 统计差异节点数量（不含 unchanged）
// 仅统计叶子差异节点（没有 children 或 children 为空），
// 避免父节点因含子差异被标记为 modified 时被重复统计
export function countDiffs(node) {
  if (!node) return { added: 0, removed: 0, modified: 0, typeChanged: 0, total: 0 }
  let added = 0, removed = 0, modified = 0, typeChanged = 0
  function walk(n) {
    if (!n) return
    const hasChildren = n.children && n.children.length > 0
    // 仅对叶子节点计数（added/removed/type-changed 永远是叶子，
    // modified 若有 children 则是容器节点，跳过避免重复统计）
    if (!hasChildren || (n.type !== 'modified' && n.type !== 'unchanged')) {
      switch (n.type) {
        case 'added': added++; break
        case 'removed': removed++; break
        case 'modified': modified++; break
        case 'type-changed': typeChanged++; break
      }
    }
    if (hasChildren) n.children.forEach(walk)
  }
  walk(node)
  return { added, removed, modified, typeChanged, total: added + removed + modified + typeChanged }
}

function excelToJson(text) {
  const rawLines = text.split('\n')
  const lines = rawLines.filter(line => line.trim().length > 0)

  if (lines.length < 2) {
    throw new Error('Excel 数据至少需要 2 行（表头 + 至少 1 行数据），请从 Excel 复制数据后粘贴到编辑器再点击此按钮')
  }

  const headers = lines[0].split('\t').map(h => h.trim())
  if (headers.length === 0 || (headers.length === 1 && headers[0] === '')) {
    throw new Error('未检测到有效的表头，请确保使用 Tab 分隔的 Excel 复制数据')
  }

  const normalizedHeaders = headers.map((h, i) => h || '字段' + (i + 1))
  const result = []

  for (let i = 1; i < lines.length; i++) {
    const cells = lines[i].split('\t').map(c => c.trim())
    const obj = {}
    normalizedHeaders.forEach((header, idx) => {
      obj[header] = cells[idx] || ''
    })
    result.push(obj)
  }

  return JSON.stringify(result, null, 2)
}

function jsonToExcel(input) {
  const data = JSON.parse(input)

  function flattenForExcel(val) {
    if (val === null || val === undefined) return ''
    if (typeof val === 'object') {
      if (Array.isArray(val)) return val.map(v => flattenForExcel(v)).join('; ')
      return JSON.stringify(val)
    }
    return String(val)
  }

  const rows = []

  if (Array.isArray(data)) {
    if (data.length === 0) throw new Error('JSON 数组为空，无法转换为 Excel 格式')
    const headerSet = new Set()
    data.forEach(item => {
      if (item && typeof item === 'object' && !Array.isArray(item)) {
        Object.keys(item).forEach(k => headerSet.add(k))
      }
    })

    if (headerSet.size === 0) {
      throw new Error('JSON 数组中的元素不是对象，无法提取表头')
    }

    const headers = [...headerSet]
    rows.push(headers.join('\t'))

    data.forEach(item => {
      if (item && typeof item === 'object' && !Array.isArray(item)) {
        rows.push(headers.map(h => {
          const raw = flattenForExcel(item[h])
          return raw.includes('\t') || raw.includes('\n') ? '"' + raw.replace(/"/g, '""') + '"' : raw
        }).join('\t'))
      } else {
        rows.push(flattenForExcel(item))
      }
    })
  } else if (typeof data === 'object' && data !== null) {
    const entries = Object.entries(data)
    rows.push('key\tvalue')
    entries.forEach(([k, v]) => {
      const valStr = flattenForExcel(v)
      const keyStr = String(k)
      rows.push(
        (keyStr.includes('\t') || keyStr.includes('\n') ? '"' + keyStr.replace(/"/g, '""') + '"' : keyStr) +
        '\t' +
        (valStr.includes('\t') || valStr.includes('\n') ? '"' + valStr.replace(/"/g, '""') + '"' : valStr)
      )
    })
  } else {
    throw new Error('JSON 数据不是数组或对象，无法转换为 Excel 格式')
  }

  return rows.join('\n')
}

function jsonToCsv(data) {
  function flattenValue(val) {
    if (val === null || val === undefined) return ''
    if (typeof val === 'object') {
      if (Array.isArray(val)) return val.map(v => flattenValue(v)).join('; ')
      return JSON.stringify(val)
    }
    return String(val)
  }

  function escapeCsv(val) {
    const str = String(val)
    if (str.includes(',') || str.includes('"') || str.includes('\n') || str.includes(';')) {
      return '"' + str.replace(/"/g, '""') + '"'
    }
    return str
  }

  let rows = []
  if (Array.isArray(data)) {
    if (data.length === 0) return ''
    const isObjArray = data.every(item => item && typeof item === 'object' && !Array.isArray(item))
    if (isObjArray) {
      const headerSet = new Set()
      data.forEach(obj => Object.keys(obj).forEach(k => headerSet.add(k)))
      const headers = [...headerSet]
      rows.push(headers.map(h => escapeCsv(h)).join(','))
      data.forEach(obj => {
        rows.push(headers.map(h => escapeCsv(flattenValue(obj[h]))).join(','))
      })
    } else {
      rows.push('index,value')
      data.forEach((item, i) => {
        rows.push(i + ',' + escapeCsv(flattenValue(item)))
      })
    }
  } else if (typeof data === 'object' && data !== null) {
    const entries = Object.entries(data)
    const hasNestedObj = entries.some(([, v]) => v && typeof v === 'object')
    if (hasNestedObj) {
      rows.push('key,value')
      entries.forEach(([k, v]) => {
        rows.push(escapeCsv(k) + ',' + escapeCsv(flattenValue(v)))
      })
    } else {
      rows.push(entries.map(([k]) => escapeCsv(k)).join(','))
      rows.push(entries.map(([, v]) => escapeCsv(flattenValue(v))).join(','))
    }
  } else {
    return String(data)
  }
  return rows.join('\n')
}

function csvToJson(csv) {
  function parseRows(text) {
    const rows = []
    let current = ''
    let inQuotes = false
    for (let i = 0; i < text.length; i++) {
      const ch = text[i]
      if (inQuotes) {
        if (ch === '"') {
          if (text[i + 1] === '"') { current += '"'; i++ }
          else { inQuotes = false }
        } else {
          current += ch
        }
      } else {
        if (ch === '"') { inQuotes = true }
        else if (ch === '\n') { rows.push(current); current = '' }
        else if (ch === '\r') { if (text[i + 1] === '\n') i++ }
        else { current += ch }
      }
    }
    if (current.trim()) rows.push(current)
    return rows
  }

  function parseRow(line) {
    const result = []
    let current = ''
    let inQuotes = false
    for (let i = 0; i < line.length; i++) {
      const ch = line[i]
      if (inQuotes) {
        if (ch === '"' && line[i + 1] === '"') { current += '"'; i++ }
        else if (ch === '"') { inQuotes = false }
        else { current += ch }
      } else {
        if (ch === '"') { inQuotes = true }
        else if (ch === ',') { result.push(current); current = '' }
        else { current += ch }
      }
    }
    result.push(current)
    return result
  }

  function inferType(val) {
    if (val === '') return ''
    if (val === 'null') return null
    if (val === 'true') return true
    if (val === 'false') return false
    if (/^-?\d+$/.test(val)) return parseInt(val, 10)
    if (/^-?\d+\.\d+$/.test(val)) return parseFloat(val)
    try {
      const parsed = JSON.parse(val)
      if (typeof parsed === 'object') return parsed
    } catch (e) {}
    return val
  }

  const rows = parseRows(csv.trim())
  if (rows.length < 2) return []

  const headers = parseRow(rows[0])

  if (headers.length === 2 && headers[0] === 'key' && headers[1] === 'value') {
    const obj = {}
    for (let i = 1; i < rows.length; i++) {
      const vals = parseRow(rows[i])
      if (vals.length >= 2) {
        obj[vals[0]] = inferType(vals[1])
      }
    }
    return obj
  }

  if (headers.length === 2 && headers[0] === 'index' && headers[1] === 'value') {
    return rows.slice(1).map(row => {
      const vals = parseRow(row)
      return inferType(vals[1] || '')
    })
  }

  return rows.slice(1).map(row => {
    const values = parseRow(row)
    const obj = {}
    headers.forEach((h, i) => {
      obj[h] = inferType(values[i] || '')
    })
    return obj
  })
}

function jsonToXml(data, rootName = 'root') {
  let xml = '<?xml version="1.0" encoding="UTF-8"?>\n'

  function escapeXml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&apos;')
  }

  function makeTag(key) {
    let tag = key.replace(/^[^a-zA-Z_\u4e00-\u9fff]/, '_$&')
    tag = tag.replace(/[^\w\u4e00-\u9fff.-]/g, '_')
    if (tag.length === 0) tag = '_'
    return tag
  }

  function toXml(obj, indent, itemTag) {
    let result = ''
    if (Array.isArray(obj)) {
      obj.forEach((item, idx) => {
        let tag = itemTag || 'item'
        if (item && typeof item === 'object' && !Array.isArray(item)) {
          const keys = Object.keys(item)
          const nameVal = item.name || item['名称'] || item['名称'] || ''
          if (nameVal) tag = makeTag(String(nameVal))
        }
        result += indent + '<' + tag + '>\n' + toXml(item, indent + '  ') + indent + '</' + tag + '>\n'
      })
    } else if (typeof obj === 'object' && obj !== null) {
      for (const [key, value] of Object.entries(obj)) {
        if (value === null || value === undefined || value === '') continue
        const tagName = makeTag(key)
        if (Array.isArray(value)) {
          result += toXml(value, indent, tagName)
        } else if (typeof value === 'object' && value !== null) {
          result += indent + '<' + tagName + '>\n' + toXml(value, indent + '  ') + indent + '</' + tagName + '>\n'
        } else {
          result += indent + '<' + tagName + '>' + escapeXml(value) + '</' + tagName + '>\n'
        }
      }
    } else if (obj !== null && obj !== undefined && obj !== '') {
      result += indent + escapeXml(obj) + '\n'
    }
    return result
  }

  xml += '<' + rootName + '>\n' + toXml(data, '  ') + '</' + rootName + '>'
  return xml
}

function xmlToJson(xml) {
  const parser = new DOMParser()
  const doc = parser.parseFromString(xml, 'text/xml')
  function nodeToObj(node) {
    if (node.nodeType === 3) return node.textContent.trim()
    const obj = {}
    const children = Array.from(node.childNodes).filter(n => n.nodeType === 1 || (n.nodeType === 3 && n.textContent.trim()))
    if (children.length === 1 && children[0].nodeType === 3) return children[0].textContent.trim()
    children.forEach(child => {
      if (child.nodeType === 1) {
        const val = nodeToObj(child)
        if (obj[child.nodeName]) {
          if (!Array.isArray(obj[child.nodeName])) obj[child.nodeName] = [obj[child.nodeName]]
          obj[child.nodeName].push(val)
        } else {
          obj[child.nodeName] = val
        }
      }
    })
    return obj
  }
  return nodeToObj(doc.documentElement)
}

function jsonToYaml(data, indent = 0) {
  const prefix = '  '.repeat(indent)

  function needsQuote(key) {
    if (!key) return true
    if (/^[a-zA-Z_\u4e00-\u9fff][a-zA-Z0-9_\u4e00-\u9fff]*$/.test(key)) return false
    return true
  }

  function yamlKey(key) {
    return needsQuote(key) ? '"' + key.replace(/\\/g, '\\\\').replace(/"/g, '\\"') + '"' : key
  }

  function yamlStrNeedsQuoting(str) {
    if (!str) return true
    // 首尾空白
    if (/^[ \t]/.test(str) || /[ \t]$/.test(str)) return true
    // 含换行、冒号空格、空格井号等特殊序列
    if (str.includes('\n') || str.includes(': ') || str.includes(' #') || str === ':') return true
    // 以 YAML 特殊指示符开头
    if (/^[-{}[\]*!&|>%'"@`?,.#]/.test(str)) return true
    // 布尔/null 字面量
    if (/^(true|false|yes|no|on|off|null|~)$/i.test(str)) return true
    // 数值（整数、浮点、科学计数法）
    if (/^[+-]?\d+(\.\d+)?([eE][+-]?\d+)?$/.test(str)) return true
    // 日期格式
    if (/^\d{4}-\d{2}-\d{2}/.test(str)) return true
    return false
  }

  if (data === null || data === undefined) return prefix + 'null\n'
  if (typeof data === 'boolean') return prefix + String(data) + '\n'
  if (typeof data === 'number') return prefix + String(data) + '\n'
  if (typeof data === 'string') {
    if (yamlStrNeedsQuoting(data)) {
      return prefix + '"' + data.replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/\n/g, '\\n') + '"\n'
    }
    return prefix + data + '\n'
  }
  if (Array.isArray(data)) {
    if (data.length === 0) return prefix + '[]\n'
    return data.map(item => {
      if (item === null || item === undefined) return prefix + '- null\n'
      if (typeof item !== 'object') return prefix + '- ' + jsonToYaml(item, 0).trim() + '\n'
      const inner = jsonToYaml(item, indent + 1)
      const firstLine = inner.trimStart()
      return prefix + '- ' + firstLine
    }).join('')
  }
  if (typeof data === 'object') {
    const entries = Object.entries(data)
    if (entries.length === 0) return prefix + '{}\n'
    return entries.map(([key, val]) => {
      const yKey = yamlKey(key)
      if (val === null || val === undefined) return prefix + yKey + ': null'
      if (typeof val !== 'object') return prefix + yKey + ': ' + jsonToYaml(val, 0).trim()
      if (Array.isArray(val) && val.length === 0) return prefix + yKey + ': []'
      if (typeof val === 'object' && Object.keys(val).length === 0) return prefix + yKey + ': {}'
      return prefix + yKey + ':\n' + jsonToYaml(val, indent + 1)
    }).join('\n') + '\n'
  }
  return prefix + String(data) + '\n'
}

function yamlToJson(yaml) {
  const rawLines = yaml.replace(/\r\n/g, '\n').replace(/\r/g, '\n').split('\n')
  const lines = []
  for (const l of rawLines) {
    const trimmed = l.trim()
    if (!trimmed || trimmed.startsWith('#')) continue
    lines.push(l.replace(/\t/g, '  '))
  }

  function getIndent(line) {
    const m = line.match(/^( *)/)
    return m ? m[1].length : 0
  }

  function splitKeyValue(str) {
    const idx = str.indexOf(': ')
    if (idx === -1) {
      const endIdx = str.indexOf(':')
      if (endIdx !== -1 && endIdx === str.length - 1) return { key: str.slice(0, -1).trim(), val: '' }
      return null
    }
    return { key: str.slice(0, idx).trim(), val: str.slice(idx + 2).trim() }
  }

  function parseValue(val) {
    if (val === 'null' || val === '~') return null
    if (val === 'true') return true
    if (val === 'false') return false
    if (val.startsWith('"') && val.endsWith('"')) return val.slice(1, -1).replace(/\\"/g, '"').replace(/\\\\/g, '\\')
    if (val.startsWith("'") && val.endsWith("'")) return val.slice(1, -1).replace(/''/g, "'")
    if (/^-?\d+$/.test(val)) return parseInt(val, 10)
    if (/^-?\d+\.\d+$/.test(val)) return parseFloat(val)
    if (val === '[]') return []
    if (val === '{}') return {}
    return val
  }

  function parseBlock(startIdx, baseIndent) {
    let i = startIdx
    if (i >= lines.length) return { _result: {}, _nextIdx: i }

    const firstTrimmed = lines[i].trim()
    const isArrayItem = firstTrimmed.startsWith('- ')

    if (isArrayItem) {
      const arr = []
      while (i < lines.length) {
        const line = lines[i]
        const indent = getIndent(line)
        if (indent < baseIndent) break
        if (indent > baseIndent) { i++; continue }
        const trimmed = line.trim()
        if (!trimmed.startsWith('- ')) break
        const afterDash = trimmed.slice(2)
        const kv = splitKeyValue(afterDash)

        if (kv && kv.key.length > 0) {
          const obj = {}
          if (kv.val === '') {
            i++
            const sub = parseBlock(i, indent + 2)
            obj[kv.key] = sub._result
            i = sub._nextIdx
          } else {
            obj[kv.key] = parseValue(kv.val)
          }
          i++
          while (i < lines.length) {
            const subLine = lines[i]
            const subIndent = getIndent(subLine)
            if (subIndent <= indent) break
            const subTrimmed = subLine.trim()
            if (subTrimmed.startsWith('- ')) break
            const subKv = splitKeyValue(subTrimmed)
            if (subKv && subKv.key.length > 0) {
              if (subKv.val === '') {
                i++
                const sub = parseBlock(i, subIndent + 2)
                obj[subKv.key] = sub._result
                i = sub._nextIdx
              } else {
                obj[subKv.key] = parseValue(subKv.val)
                i++
              }
            } else {
              i++
            }
          }
          arr.push(obj)
        } else {
          arr.push(parseValue(afterDash))
          i++
        }
      }
      return { _result: arr, _nextIdx: i }
    }

    const obj = {}
    while (i < lines.length) {
      const line = lines[i]
      const indent = getIndent(line)
      if (indent < baseIndent) break
      if (indent > baseIndent) { i++; continue }
      const trimmed = line.trim()
      if (trimmed.startsWith('- ')) break
      const kv = splitKeyValue(trimmed)
      if (!kv) { i++; continue }
      if (kv.val === '') {
        i++
        const sub = parseBlock(i, indent + 2)
        obj[kv.key] = sub._result
        i = sub._nextIdx
      } else {
        obj[kv.key] = parseValue(kv.val)
        i++
      }
    }
    return { _result: obj, _nextIdx: i }
  }

  const parsed = parseBlock(0, 0)
  return parsed._result
}
