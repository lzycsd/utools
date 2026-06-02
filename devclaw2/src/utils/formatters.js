export function formatJs(code, action) {
  if (action === 'minify') {
    let stringLiterals = []
    let lineComments = []
    let blockComments = []
    let result = code
      .replace(/'[^']*'|"[^"]*"/g, (match) => {
        stringLiterals.push(match)
        return `__STR${stringLiterals.length - 1}__`
      })
      .replace(/\/\/[^\n]*/g, (match) => {
        lineComments.push(match)
        return `__LCMT${lineComments.length - 1}__`
      })
      .replace(/\/\*[\s\S]*?\*\//g, (match) => {
        blockComments.push(match)
        return `__BCMT${blockComments.length - 1}__`
      })
      .replace(/\s+/g, ' ')
      .replace(/\s*{/g, '{')
      .replace(/}\s*/g, '}')
      .replace(/\s*;/g, ';')
      .replace(/,\s*/g, ',')
      .replace(/\s*\(/g, '(')
      .replace(/\)\s*/g, ')')
      .replace(/\s*:/g, ':')
      .replace(/__BCMT(\d+)__/g, (_, idx) => blockComments[parseInt(idx)])
      .replace(/__LCMT(\d+)__/g, (_, idx) => lineComments[parseInt(idx)])
      .replace(/__STR(\d+)__/g, (_, idx) => stringLiterals[parseInt(idx)])
      .trim()
    return result
  }

  if (action === 'obfuscate') {
    let variables = code.match(/var\s+([a-zA-Z_$][a-zA-Z0-9_$]*)/g) || []
    let varMap = {}
    variables.forEach((v) => {
      let varName = v.replace('var ', '')
      if (!varMap[varName]) {
        varMap[varName] = '_0x' + Math.floor(Math.random() * 0xFFFF).toString(16)
      }
    })
    for (let [original, obfuscated] of Object.entries(varMap)) {
      code = code.replace(new RegExp('\\b' + original + '\\b', 'g'), obfuscated)
    }
    let strings = code.match(/"[^"]*"|'[^']*'/g) || []
    let stringMap = {}
    let stringArray = []
    strings.forEach((str, i) => {
      if (!stringMap[str]) {
        stringMap[str] = i
        stringArray.push(str)
      }
    })
    for (let [original, index] of Object.entries(stringMap)) {
      code = code.replace(new RegExp(original.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g'), '_0x425b[' + index + ']')
    }
    return 'var _0x425b=' + JSON.stringify(stringArray) + ';var _0x3615=function(_0x425b9c){_0x425b9c=_0x425b9c-0x0;var _0x370b7a=_0x425b[_0x425b9c];return _0x370b7a;};' + code
  }

  let indentLevel = 0
  let formatted = ''
  let inString = false
  let stringChar = ''
  let inComment = false
  let inMultiLineComment = false
  let inFunctionCall = 0

  for (let i = 0; i < code.length; i++) {
    let char = code[i]
    let nextChar = code[i + 1]

    if (!inString && !inMultiLineComment) {
      if (char === '/' && nextChar === '/') {
        inComment = true
        formatted += char + nextChar
        i++
        continue
      } else if (char === '/' && nextChar === '*') {
        inMultiLineComment = true
        formatted += char + nextChar
        i++
        continue
      }
    }

    if (inComment && char === '\n') {
      inComment = false
      formatted += char + '  '.repeat(indentLevel)
      continue
    } else if (inMultiLineComment && char === '*' && nextChar === '/') {
      inMultiLineComment = false
      formatted += char + nextChar
      i++
      continue
    }

    if (!inComment && !inMultiLineComment) {
      if ((char === '"' || char === "'") && code[i - 1] !== '\\') {
        if (!inString) {
          inString = true
          stringChar = char
        } else if (char === stringChar) {
          inString = false
        }
      }
    }

    if (!inString && !inComment && !inMultiLineComment) {
      if (char === '(') {
        inFunctionCall++
        formatted += char
        if (nextChar && nextChar !== ' ' && nextChar !== ')' && nextChar !== '\n') formatted += ' '
      } else if (char === ')') {
        inFunctionCall--
        if (nextChar && nextChar !== ' ' && nextChar !== ';' && nextChar !== '}' && nextChar !== ']') {
          formatted += char + ' '
        } else {
          formatted += char
        }
      } else if (char === '{' || char === '[') {
        formatted += char + '\n' + '  '.repeat(++indentLevel)
      } else if (char === '}' || char === ']') {
        formatted += '\n' + '  '.repeat(--indentLevel) + char
        if (nextChar && nextChar !== ',' && nextChar !== ';' && nextChar !== '}' && nextChar !== ']') formatted += ' '
      } else if (char === ';') {
        formatted += char + '\n' + '  '.repeat(indentLevel)
      } else if (char === ',') {
        formatted += char
        if (inFunctionCall === 0) {
          formatted += '\n' + '  '.repeat(indentLevel)
        } else {
          formatted += ' '
        }
      } else if (char === ' ') {
        if (nextChar && nextChar !== ' ' && nextChar !== '\n' && nextChar !== '\t') formatted += ' '
      } else if (char === '\n') {
        formatted += '\n' + '  '.repeat(indentLevel)
      } else {
        formatted += char
      }
    } else {
      formatted += char
    }
  }

  return formatted.replace(/\n\s*\n/g, '\n\n').trim()
}

export function formatCss(code, action) {
  if (action === 'minify') {
    let blockComments = []
    return code
      .replace(/\/\*[\s\S]*?\*\//g, (match) => {
        blockComments.push(match)
        return `__CMT${blockComments.length - 1}__`
      })
      .replace(/\s+/g, ' ')
      .replace(/\s*{/g, '{')
      .replace(/}\s*/g, '}')
      .replace(/\s*;/g, ';')
      .replace(/\s*,/g, ',')
      .replace(/__CMT(\d+)__/g, (_, idx) => blockComments[parseInt(idx)])
  }
  return code.replace(/\{/g, ' {\n  ').replace(/\}/g, '\n}\n').replace(/;/g, ';\n  ')
}

export function formatXml(code, action) {
  if (action === 'minify') {
    return code.replace(/>\s+</g, '><').replace(/\s+/g, ' ').trim()
  }
  let formatted = ''
  let indent = 0
  const indentStr = '  '
  const tokens = []
  let lastIndex = 0
  const tempRegex = /<\?[^?]*\?>|<\!--[\s\S]*?-->|<!\[CDATA\[[\s\S]*?\]\]>|<\/[^>]+>|<[^>\/]+(?:\s+[^>]*)*\/?>/g
  let match
  while ((match = tempRegex.exec(code)) !== null) {
    if (match.index > lastIndex) {
      const text = code.slice(lastIndex, match.index)
      if (text.trim()) tokens.push({ type: 'text', value: text.trim() })
    }
    const tagContent = match[0]
    if (tagContent.startsWith('</')) tokens.push({ type: 'close', value: tagContent })
    else if (tagContent.startsWith('<?') || tagContent.startsWith('<!') || tagContent.startsWith('<![CDATA[')) tokens.push({ type: 'special', value: tagContent })
    else if (tagContent.endsWith('/>')) tokens.push({ type: 'self-close', value: tagContent })
    else tokens.push({ type: 'open', value: tagContent })
    lastIndex = match.index + tagContent.length
  }
  let i = 0
  while (i < tokens.length) {
    const token = tokens[i]
    if (token.type === 'open') {
      const openTagName = token.value.match(/^<([^\s>\/]+)/)?.[1]
      const nextToken = tokens[i + 1]
      const nextNextToken = tokens[i + 2]
      if (nextToken && nextToken.type === 'text' && nextNextToken && nextNextToken.type === 'close') {
        const closeTagName = nextNextToken.value.match(/^<\/([^\s>]+)/)?.[1]
        if (openTagName === closeTagName) {
          formatted += '\n' + indentStr.repeat(indent) + token.value + nextToken.value + nextNextToken.value
          i += 3
          continue
        }
      }
      formatted += '\n' + indentStr.repeat(indent) + token.value
      indent++
    } else if (token.type === 'close') {
      indent--
      formatted += '\n' + indentStr.repeat(Math.max(0, indent)) + token.value
    } else if (token.type === 'self-close') {
      formatted += '\n' + indentStr.repeat(indent) + token.value
    } else if (token.type === 'special') {
      formatted += '\n' + indentStr.repeat(indent) + token.value
    } else if (token.type === 'text') {
      formatted += token.value
    }
    i++
  }
  return formatted.trim()
}

export function formatSql(code, action) {
  if (action === 'minify') {
    let lines = code.split('\n')
    let result = []
    for (let line of lines) {
      let commentStart = -1
      let inStr = false
      let strChar = ''
      for (let i = 0; i < line.length; i++) {
        let c = line[i]
        if ((c === "'" || c === '"') && (i === 0 || line[i - 1] !== '\\')) {
          if (!inStr) { inStr = true; strChar = c }
          else if (c === strChar) { inStr = false }
        }
        if (!inStr && c === '-' && line[i + 1] === '-') {
          commentStart = i
          break
        }
      }
      if (commentStart >= 0) {
        let sqlPart = line.substring(0, commentStart)
        let commentPart = line.substring(commentStart)
        let minified = sqlPart.replace(/\s+/g, ' ').replace(/\s*([,()])\s*/g, '$1').trim()
        result.push(minified ? minified + ' ' + commentPart.trim() : commentPart.trim())
      } else {
        let minified = line.replace(/\s+/g, ' ').replace(/\s*([,()])\s*/g, '$1').trim()
        if (minified) result.push(minified)
      }
    }
    return result.join('\n')
  }
  let stringLiterals = []
  let sql = code.replace(/'[^']*'/g, (match) => {
    stringLiterals.push(match)
    return `__STR${stringLiterals.length - 1}__`
  })
  let lineComments = []
  sql = sql.replace(/--[^\n]*/g, (match) => {
    lineComments.push(match)
    return `__CMT${lineComments.length - 1}__`
  })
  let fwGroups = []
  sql = sql.replace(/（[^）]*）/g, (match) => {
    fwGroups.push(match)
    return `__FW${fwGroups.length - 1}__`
  })
  sql = sql.replace(/[^\S\n]+/g, ' ')
  sql = sql.split('\n').map(l => l.trim()).join('\n')
  sql = sql.replace(/\n{3,}/g, '\n\n').trim()
  const keywordPatterns = [
    'LEFT\\s+JOIN', 'RIGHT\\s+JOIN', 'INNER\\s+JOIN', 'OUTER\\s+JOIN', 'CROSS\\s+JOIN', 'FULL\\s+JOIN',
    'GROUP\\s+BY', 'ORDER\\s+BY', 'INSERT\\s+INTO', 'DELETE\\s+FROM', 'UNION\\s+ALL',
    'SELECT', 'FROM', 'WHERE', 'JOIN', 'ON', 'AND', 'OR', 'HAVING', 'LIMIT', 'OFFSET',
    'VALUES', 'SET', 'UPDATE', 'INSERT', 'DELETE', 'UNION', 'CREATE', 'ALTER', 'DROP'
  ]
  sql = sql.replace(new RegExp('\\s+(' + keywordPatterns.join('|') + ')\\b', 'gi'), '\n$1')
  sql = sql.replace(/__FW(\d+)__/g, (_, idx) => fwGroups[parseInt(idx)])
  sql = sql.replace(/__CMT(\d+)__/g, (match, idx) => lineComments[parseInt(idx)].trimEnd() + '\n')
  sql = sql.replace(/__STR(\d+)__/g, (match, idx) => stringLiterals[parseInt(idx)])
  let lines = sql.split('\n')
  let indent = 0
  let resultLines = []
  for (let line of lines) {
    line = line.trim()
    if (!line) continue
    const upperLine = line.toUpperCase()
    if (/^SELECT\b/i.test(upperLine)) { resultLines.push(line); indent = 1 }
    else if (/^FROM\b/i.test(upperLine)) { indent = 0; resultLines.push(line) }
    else if (/^(WHERE|HAVING|LIMIT|OFFSET)\b/i.test(upperLine)) { indent = 0; resultLines.push(line) }
    else if (/^(GROUP\s+BY|ORDER\s+BY)\b/i.test(upperLine)) { indent = 0; resultLines.push(line) }
    else if (/^(LEFT\s+JOIN|RIGHT\s+JOIN|INNER\s+JOIN|OUTER\s+JOIN|CROSS\s+JOIN|FULL\s+JOIN|JOIN)\b/i.test(upperLine)) { indent = 0; resultLines.push(line) }
    else if (/^ON\b/i.test(upperLine)) { resultLines.push('  ' + line) }
    else if (/^(AND|OR)\b/i.test(upperLine)) { resultLines.push('    ' + line) }
    else if (/^(INSERT\s+INTO|UPDATE|DELETE\s+FROM)\b/i.test(upperLine)) { indent = 0; resultLines.push(line) }
    else if (/^(VALUES|SET)\b/i.test(upperLine)) { indent = 1; resultLines.push('  ' + line) }
    else if (/^UNION\b/i.test(upperLine)) { indent = 0; resultLines.push(line) }
    else { resultLines.push('  '.repeat(indent) + line) }
  }
  return resultLines.join('\n')
}

export function formatHtml(code, action) {
  if (action === 'minify') {
    return code.replace(/>\s+</g, '><').replace(/\s+/g, ' ').trim()
  }
  let html = code.trim()
  html = html.replace(/>\s+</g, '><')
  let formatted = ''
  let indent = 0
  const indentStr = '  '
  const tokens = []
  let lastIndex = 0
  const tempRegex = /<\?[^?]*\?>|<\!--[\s\S]*?-->|<!\[CDATA\[[\s\S]*?\]\]>|<\/?[a-zA-Z][a-zA-Z0-9]*(?:\s+[^>]*)*\/?>/g
  let match
  while ((match = tempRegex.exec(html)) !== null) {
    if (match.index > lastIndex) {
      const text = html.slice(lastIndex, match.index)
      if (text.trim()) tokens.push({ type: 'text', value: text.trim() })
    }
    const tagContent = match[0]
    if (tagContent.startsWith('</')) tokens.push({ type: 'close', value: tagContent })
    else if (tagContent.startsWith('<?') || tagContent.startsWith('<!') || tagContent.startsWith('<![CDATA[')) tokens.push({ type: 'special', value: tagContent })
    else if (tagContent.endsWith('/>')) tokens.push({ type: 'self-close', value: tagContent })
    else tokens.push({ type: 'open', value: tagContent })
    lastIndex = match.index + tagContent.length
  }
  let i = 0
  while (i < tokens.length) {
    const token = tokens[i]
    if (token.type === 'open') {
      const openTagName = token.value.match(/^<([^\s>\/]+)/)?.[1]
      const nextToken = tokens[i + 1]
      const nextNextToken = tokens[i + 2]
      if (nextToken && nextToken.type === 'text' && nextNextToken && nextNextToken.type === 'close') {
        const closeTagName = nextNextToken.value.match(/^<\/([^\s>]+)/)?.[1]
        if (openTagName === closeTagName) {
          formatted += '\n' + indentStr.repeat(indent) + token.value + nextToken.value + nextNextToken.value
          i += 3
          continue
        }
      }
      formatted += '\n' + indentStr.repeat(indent) + token.value
      indent++
    } else if (token.type === 'close') {
      indent--
      formatted += '\n' + indentStr.repeat(Math.max(0, indent)) + token.value
    } else if (token.type === 'self-close') {
      formatted += '\n' + indentStr.repeat(indent) + token.value
    } else if (token.type === 'special') {
      formatted += '\n' + indentStr.repeat(indent) + token.value
    } else if (token.type === 'text') {
      formatted += token.value
    }
    i++
  }
  return formatted.trim()
}

export function formatSimple(code) {
  return code.replace(/:/g, ':\n  ').replace(/\n\s*\n/g, '\n\n')
}

export function formatBrace(code) {
  return code.replace(/\{/g, ' {\n  ').replace(/\}/g, '\n}').replace(/;/g, ';\n')
}

const CN_NUM = ['零', '壹', '贰', '叁', '肆', '伍', '陆', '柒', '捌', '玖']
const CN_UNIT = ['', '拾', '佰', '仟']
const CN_SECTION = ['', '万', '亿']
const CN_NUM_MAP = { '零': 0, '壹': 1, '贰': 2, '叁': 3, '肆': 4, '伍': 5, '陆': 6, '柒': 7, '捌': 8, '玖': 9 }
const CN_UNIT_MAP = { '拾': 10, '佰': 100, '仟': 1000 }

function convertSection(num) {
  let result = ''
  let digits = [num % 10, Math.floor(num / 10) % 10, Math.floor(num / 100) % 10, Math.floor(num / 1000) % 10]
  let zeroFlag = false
  for (let i = 3; i >= 0; i--) {
    if (digits[i] === 0) {
      zeroFlag = true
    } else {
      if (zeroFlag) { result += '零'; zeroFlag = false }
      result += CN_NUM[digits[i]] + CN_UNIT[i]
    }
  }
  return result
}

function convertInteger(num) {
  if (num === 0) return '零'
  let sections = []
  while (num > 0) { sections.push(num % 10000); num = Math.floor(num / 10000) }
  let result = ''
  for (let i = sections.length - 1; i >= 0; i--) {
    if (sections[i] === 0) {
      if (result && !result.endsWith('零')) result += '零'
      continue
    }
    if (result && !result.endsWith('零') && sections[i] < 1000) result += '零'
    result += convertSection(sections[i]) + CN_SECTION[i]
  }
  return result
}

export function arabicToFinancial(str) {
  if (!str || !/^-?\d+(\.\d+)?$/.test(str.trim())) return null
  let num = parseFloat(str.trim())
  if (isNaN(num)) return null
  let negative = false
  if (num < 0) { negative = true; num = Math.abs(num) }
  let parts = num.toFixed(2).split('.')
  let integerPart = parseInt(parts[0])
  let decimalPart = parts[1]
  if (integerPart > 999999999999) return null
  let result = ''
  if (integerPart === 0 && decimalPart === '00') return '零元整'
  if (integerPart > 0) {
    result += convertInteger(integerPart) + '元'
  }
  if (decimalPart === '00') {
    result += '整'
  } else {
    let jiao = parseInt(decimalPart[0])
    let fen = parseInt(decimalPart[1])
    if (jiao > 0) {
      result += CN_NUM[jiao] + '角'
    } else if (integerPart > 0) {
      result += '零'
    }
    if (fen > 0) {
      result += CN_NUM[fen] + '分'
    }
  }
  if (negative) result = '负' + result
  return result
}

function parseIntegerGroup(str) {
  let result = 0
  let currentNum = 0
  for (let i = 0; i < str.length; i++) {
    let char = str[i]
    if (char === '零') continue
    if (CN_NUM_MAP[char] !== undefined) {
      currentNum = CN_NUM_MAP[char]
    } else if (CN_UNIT_MAP[char] !== undefined) {
      if (currentNum === 0) currentNum = 1
      result += currentNum * CN_UNIT_MAP[char]
      currentNum = 0
    }
  }
  return result + currentNum
}

function parseFinancialInteger(str) {
  if (!str || str === '零') return 0
  let result = 0
  let section = 0
  let buf = ''
  for (let i = 0; i < str.length; i++) {
    let char = str[i]
    if (char === '亿') {
      section = (section + parseIntegerGroup(buf)) * 100000000
      result += section
      section = 0; buf = ''
    } else if (char === '万') {
      section = (section + parseIntegerGroup(buf)) * 10000
      result += section
      section = 0; buf = ''
    } else {
      buf += char
    }
  }
  result += section + parseIntegerGroup(buf)
  return result
}

export function financialToArabic(str) {
  if (!str) return null
  let s = str.trim().replace(/[整正]$/, '')
  let negative = false
  if (s.startsWith('负')) { negative = true; s = s.substring(1) }
  let parts = s.split(/[元圆]/)
  let intPart = parts[0] || ''
  let decPart = parts[1] || ''
  let intVal = parseFinancialInteger(intPart)
  let decVal = 0
  if (decPart) {
    let jiaoMatch = decPart.match(/([零壹贰叁肆伍陆柒捌玖])角/)
    let fenMatch = decPart.match(/([零壹贰叁肆伍陆柒捌玖])分/)
    if (jiaoMatch) decVal += CN_NUM_MAP[jiaoMatch[1]] * 0.1
    if (fenMatch) decVal += CN_NUM_MAP[fenMatch[1]] * 0.01
  }
  let result = intVal + decVal
  if (negative) result = -result
  return result.toString()
}

export function detectFinancialType(str) {
  if (!str) return null
  let trimmed = str.trim()
  if (/^-?\d+(\.\d+)?$/.test(trimmed)) return 'arabic'
  if (/[壹贰叁肆伍陆柒捌玖拾佰仟万亿元圆角分]/.test(trimmed)) return 'financial'
  return null
}
