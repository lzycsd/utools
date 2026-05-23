export function formatJs(code, action) {
  if (action === 'minify') {
    return code
      .replace(/\s+/g, ' ')
      .replace(/\s*{/g, '{')
      .replace(/}\s*/g, '}')
      .replace(/\s*;/g, ';')
      .replace(/,\s*/g, ',')
      .replace(/\s*\(/g, '(')
      .replace(/\)\s*/g, ')')
      .replace(/\s*:/g, ':')
      .trim()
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
    return code.replace(/\s+/g, ' ').replace(/\s*{/g, '{').replace(/}\s*/g, '}').replace(/\s*;/g, ';').replace(/\s*,/g, ',')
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
    return code.replace(/\s+/g, ' ').replace(/\s*([,()])\s*/g, '$1').trim()
  }
  let sql = code.replace(/\s+/g, ' ').trim()
  const stringLiterals = []
  sql = sql.replace(/'[^']*'/g, (match) => {
    stringLiterals.push(match)
    return `__STR${stringLiterals.length - 1}__`
  })
  const keywordPatterns = [
    'LEFT\\s+JOIN', 'RIGHT\\s+JOIN', 'INNER\\s+JOIN', 'OUTER\\s+JOIN', 'CROSS\\s+JOIN', 'FULL\\s+JOIN',
    'GROUP\\s+BY', 'ORDER\\s+BY', 'INSERT\\s+INTO', 'DELETE\\s+FROM', 'UNION\\s+ALL',
    'SELECT', 'FROM', 'WHERE', 'JOIN', 'ON', 'AND', 'OR', 'HAVING', 'LIMIT', 'OFFSET',
    'VALUES', 'SET', 'UPDATE', 'INSERT', 'DELETE', 'UNION', 'CREATE', 'ALTER', 'DROP'
  ]
  sql = sql.replace(new RegExp('\\s+(' + keywordPatterns.join('|') + ')\\b', 'gi'), '\n$1')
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
