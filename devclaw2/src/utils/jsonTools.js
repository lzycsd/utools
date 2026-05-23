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
    default:
      return input
  }
}

function jsonToCsv(data) {
  if (!Array.isArray(data) || data.length === 0) return ''
  const headers = Object.keys(data[0])
  const rows = data.map(obj => headers.map(h => {
    const val = String(obj[h] ?? '')
    return val.includes(',') || val.includes('"') || val.includes('\n') ? '"' + val.replace(/"/g, '""') + '"' : val
  }).join(','))
  return [headers.join(','), ...rows].join('\n')
}

function csvToJson(csv) {
  const lines = csv.trim().split('\n')
  if (lines.length < 2) return []
  const parseRow = (line) => {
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
        else if (ch === ',') { result.push(current.trim()); current = '' }
        else { current += ch }
      }
    }
    result.push(current.trim())
    return result
  }
  const headers = parseRow(lines[0])
  return lines.slice(1).map(line => {
    const values = parseRow(line)
    const obj = {}
    headers.forEach((h, i) => { obj[h] = values[i] || '' })
    return obj
  })
}

function jsonToXml(data, rootName = 'root') {
  let xml = '<?xml version="1.0" encoding="UTF-8"?>\n'
  function toXml(obj, indent) {
    let result = ''
    if (Array.isArray(obj)) {
      obj.forEach(item => {
        result += indent + '<item>\n' + toXml(item, indent + '  ') + indent + '</item>\n'
      })
    } else if (typeof obj === 'object' && obj !== null) {
      for (const [key, value] of Object.entries(obj)) {
        let tagName = key.replace(/^[0-9]/, '_$&').replace(/[^a-zA-Z0-9_-]/g, '_')
        if (tagName.length === 0) tagName = '_'
        if (Array.isArray(value)) {
          value.forEach(item => {
            result += indent + '<' + tagName + '>\n' + toXml(item, indent + '  ') + indent + '</' + tagName + '>\n'
          })
        } else if (typeof value === 'object' && value !== null) {
          result += indent + '<' + tagName + '>\n' + toXml(value, indent + '  ') + indent + '</' + tagName + '>\n'
        } else {
          const escaped = String(value).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;')
          result += indent + '<' + tagName + '>' + escaped + '</' + tagName + '>\n'
        }
      }
    } else {
      const escaped = String(obj).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;')
      result += indent + escaped + '\n'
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
  if (data === null || data === undefined) return prefix + 'null\n'
  if (typeof data === 'string') return prefix + '"' + data.replace(/"/g, '\\"') + '"\n'
  if (typeof data === 'number' || typeof data === 'boolean') return prefix + String(data) + '\n'
  if (Array.isArray(data)) {
    if (data.length === 0) return prefix + '[]\n'
    return data.map(item => prefix + '- ' + jsonToYaml(item, indent + 1).trimStart()).join('')
  }
  if (typeof data === 'object') {
    const entries = Object.entries(data)
    if (entries.length === 0) return prefix + '{}\n'
    return entries.map(([key, val]) => {
      if (typeof val === 'object' && val !== null && !Array.isArray(val) && Object.keys(val).length > 0) {
        return prefix + key + ':\n' + jsonToYaml(val, indent + 1)
      }
      if (Array.isArray(val) && val.length > 0) {
        return prefix + key + ':\n' + jsonToYaml(val, indent + 1)
      }
      return prefix + key + ': ' + jsonToYaml(val, 0).trim()
    }).join('\n') + '\n'
  }
  return prefix + String(data) + '\n'
}

function yamlToJson(yaml) {
  const lines = yaml.split('\n').filter(l => !l.trim().startsWith('#') && l.trim())
  function parseValue(val) {
    if (val === 'null' || val === '~') return null
    if (val === 'true') return true
    if (val === 'false') return false
    if (/^-?\d+$/.test(val)) return parseInt(val)
    if (/^-?\d+\.\d+$/.test(val)) return parseFloat(val)
    if (val.startsWith('"') && val.endsWith('"')) return val.slice(1, -1)
    if (val.startsWith("'") && val.endsWith("'")) return val.slice(1, -1)
    return val
  }
  function getIndent(line) {
    const match = line.match(/^(\s*)/)
    return match ? match[1].length : 0
  }
  function parseBlock(startIdx, baseIndent) {
    const result = {}
    let i = startIdx
    while (i < lines.length) {
      const line = lines[i]
      const indent = getIndent(line)
      if (indent < baseIndent) break
      const trimmed = line.trim()
      if (trimmed.startsWith('- ')) {
        if (!result._array) result._array = []
        result._array.push(parseValue(trimmed.slice(2)))
        i++
        continue
      }
      const colonIdx = trimmed.indexOf(':')
      if (colonIdx === -1) { i++; continue }
      const key = trimmed.slice(0, colonIdx).trim()
      const val = trimmed.slice(colonIdx + 1).trim()
      if (val === '') {
        i++
        const subResult = parseBlock(i, indent + 2)
        result[key] = subResult._array ? subResult._array : subResult
        continue
      }
      result[key] = parseValue(val)
      i++
    }
    return result
  }
  const parsed = parseBlock(0, 0)
  return parsed._array ? parsed._array : parsed
}
