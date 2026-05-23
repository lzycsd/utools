// 全局变量
let currentFormatTool = 'js';
let currentJsonTool = 'json';
let toolUsage = {
  'js': 0,
  'js-obfuscate': 0,
  'css': 0,
  'xml': 0,
  'sql': 0,
  'python': 0,
  'vbscript': 0,
  'ruby': 0,
  'perl': 0,
  'csharp': 0,
  'java': 0,
  'php': 0,
  'c': 0
};

function showNotification(panelId, message, type = 'info') {
  const notificationEl = document.getElementById(`notification-${panelId}`);
  if (!notificationEl) return;
  
  notificationEl.textContent = message;
  notificationEl.className = `notification-area ${type} show`;
  
  setTimeout(() => {
    notificationEl.classList.remove('show');
  }, 15000);
}

function clearNotification(panelId) {
  const notificationEl = document.getElementById(`notification-${panelId}`);
  if (!notificationEl) return;
  notificationEl.classList.remove('show');
}

// 设置格式化工具
function setFormatTool(toolId) {
  // 更新按钮
  updateFormatButtons(toolId);
  
  // 更新输入框占位符
  updateInputPlaceholder(toolId);
  
  currentFormatTool = toolId;
  
  // 清空输入
  document.getElementById('format-input').value = '';
}

// 设置 JSON 工具
function setJsonTool(toolId) {
  // 更新按钮
  updateJsonButtons(toolId);
  
  currentJsonTool = toolId;
}

// 更新 JSON 按钮
function updateJsonButtons(toolId) {
  const buttonGroup = document.getElementById('json-buttons');
  const buttons = `
    <button class="primary" onclick="handleJson('format')">格式化</button>
    <button onclick="handleJson('minify')">压缩</button>
    <button onclick="handleJson('validate')">校验</button>
    <button onclick="handleJson('escape')">转义</button>
    <button onclick="handleJson('unescape')">反转义</button>
    <button onclick="handleJson('toCsv')">转 CSV</button>
    <button onclick="handleJson('fromCsv')">CSV转JSON</button>
    <button onclick="handleJson('toXml')">转 XML</button>
    <button onclick="handleJson('fromXml')">XML转JSON</button>
    <button onclick="handleJson('toYaml')">转 YAML</button>
    <button onclick="handleJson('fromYaml')">YAML转JSON</button>
    <button onclick="handleClear('json')">清空</button>
    <button onclick="addJsonDemoData()">示例数据</button>
    <button onclick="copyToClipboard('json')">复制</button>
  `;
  buttonGroup.innerHTML = buttons;
}

// 更新格式化按钮
function updateFormatButtons(toolId) {
  const buttonGroup = document.getElementById('format-buttons');
  let buttons = '';
  
  switch (toolId) {
    case 'js':
      buttons = `
        <button class="primary" onclick="handleFormat('js', 'format', 'js')">格式化</button>
        <button onclick="handleFormat('js', 'minify', 'js')">压缩</button>
        <button onclick="handleClear('format')">清空</button>
        <button onclick="addDemoData('js')">示例数据</button>
        <button onclick="copyToClipboard('format')">复制</button>
      `;
      break;
    case 'js-obfuscate':
      buttons = `
        <button class="primary" onclick="handleFormat('js', 'obfuscate', 'js-obfuscate')">混淆加密</button>
        <button onclick="handleClear('format')">清空</button>
        <button onclick="addDemoData('js-obfuscate')">示例数据</button>
        <button onclick="copyToClipboard('format')">复制</button>
      `;
      break;
    case 'css':
      buttons = `
        <button class="primary" onclick="handleFormat('css', 'format', 'css')">格式化</button>
        <button onclick="handleFormat('css', 'minify', 'css')">压缩</button>
        <button onclick="handleClear('format')">清空</button>
        <button onclick="addDemoData('css')">示例数据</button>
        <button onclick="copyToClipboard('format')">复制</button>
      `;
      break;
    case 'xml':
      buttons = `
        <button class="primary" onclick="handleFormat('xml', 'format', 'xml')">格式化</button>
        <button onclick="handleFormat('xml', 'minify', 'xml')">压缩</button>
        <button onclick="handleClear('format')">清空</button>
        <button onclick="addDemoData('xml')">示例数据</button>
        <button onclick="copyToClipboard('format')">复制</button>
      `;
      break;
    case 'sql':
      buttons = `
        <button class="primary" onclick="handleFormat('sql', 'format', 'sql')">格式化</button>
        <button onclick="handleFormat('sql', 'minify', 'sql')">压缩</button>
        <button onclick="handleClear('format')">清空</button>
        <button onclick="addDemoData('sql')">示例数据</button>
        <button onclick="copyToClipboard('format')">复制</button>
      `;
      break;
    case 'html':
      buttons = `
        <button class="primary" onclick="handleFormat('html', 'format', 'html')">格式化</button>
        <button onclick="handleFormat('html', 'minify', 'html')">压缩</button>
        <button onclick="handleClear('format')">清空</button>
        <button onclick="addDemoData('html')">示例数据</button>
        <button onclick="copyToClipboard('format')">复制</button>
      `;
      break;
    case 'case':
      buttons = `
        <button class="primary" onclick="handleCaseConvert('uppercase')">大写</button>
        <button onclick="handleCaseConvert('lowercase')">小写</button>
        <button onclick="handleCaseConvert('capitalize')">首字母大写</button>
        <button onclick="handleClear('case')">清空</button>
        <button onclick="addDemoData('case')">示例数据</button>
        <button onclick="copyToClipboard('case')">复制</button>
      `;
      break;
    default:
      buttons = `
        <button class="primary" onclick="handleFormat('${toolId}', 'format', '${toolId}')">格式化</button>
        <button onclick="handleClear('format')">清空</button>
        <button onclick="addDemoData('${toolId}')">示例数据</button>
        <button onclick="copyToClipboard('format')">复制</button>
      `;
  }
  
  buttonGroup.innerHTML = buttons;
}

// 更新输入框占位符
function updateInputPlaceholder(toolId) {
  const input = document.getElementById('format-input');
  let placeholder = '输入文本';
  
  switch (toolId) {
    case 'js':
      placeholder = '输入JS';
      break;
    case 'js-obfuscate':
      placeholder = '输入JS';
      break;
    case 'css':
      placeholder = '输入CSS';
      break;
    case 'xml':
      placeholder = '输入XML';
      break;
    case 'sql':
      placeholder = '输入SQL';
      break;
    case 'python':
      placeholder = '输入Python';
      break;
    case 'vbscript':
      placeholder = '输入VBScript';
      break;
    case 'ruby':
      placeholder = '输入Ruby';
      break;
    case 'perl':
      placeholder = '输入Perl';
      break;
    case 'csharp':
      placeholder = '输入C#';
      break;
    case 'java':
      placeholder = '输入Java';
      break;
    case 'php':
      placeholder = '输入PHP';
      break;
    case 'c':
      placeholder = '输入C语言';
      break;
    case 'html':
      placeholder = '输入HTML';
      break;
    case 'case':
      placeholder = '输入文本';
      break;
  }
  
  input.placeholder = placeholder;
}

// 显示提示消息（向后兼容，使用通知区域）
function showSnackbar(message) {
  // 默认显示在 case 面板的通知区域
  showNotification('case', message, 'info');
}

// 复制到剪贴板
function copyToClipboard(type) {
  let text = '';
  
  switch (type) {
    case 'case':
      text = document.getElementById('case-input').value;
      break;
    case 'format':
      text = document.getElementById('format-input').value;
      break;
    case 'json':
      text = document.getElementById('json-input').value;
      break;
    case 'base64':
      text = document.getElementById('base64-input').value;
      break;
    case 'timestamp':
      text = document.getElementById('timestamp-input').value;
      break;
  }
  
  if (text) {
    navigator.clipboard.writeText(text)
      .then(() => {
        showNotification(type, '已复制到剪贴板', 'success');
      })
      .catch(err => {
        showNotification(type, '复制失败', 'error');
      });
  }
}

// 大小写转换
function handleCaseConvert(type) {
  const input = document.getElementById('case-input');
  
  if (!input.value) {
    showNotification('case', '请输入文本', 'warning');
    return;
  }
  
  let result = '';
  switch (type) {
    case 'uppercase':
      result = input.value.toUpperCase();
      break;
    case 'lowercase':
      result = input.value.toLowerCase();
      break;
    case 'capitalize':
      result = input.value.split(' ').map(word => 
        word.charAt(0).toUpperCase() + word.slice(1).toLowerCase()
      ).join(' ');
      break;
    default:
      result = input.value;
  }
  
  input.value = result;
  updateToolUsage('case');
  showNotification('case', '转换完成', 'success');
}

// 格式化处理
function handleFormat(type, action = 'format', toolId = null) {
  const input = document.getElementById('format-input');
  
  if (!input.value) {
    showNotification('format', '请输入文本', 'warning');
    return;
  }
  
  try {
    let result = '';
    switch (type) {
      case 'js':
        if (action === 'format') {
          // 标准 JavaScript 格式化实现
          let code = input.value;
          let indentLevel = 0;
          let formatted = '';
          let inString = false;
          let stringChar = '';
          let inComment = false;
          let inMultiLineComment = false;
          let inFunctionCall = 0;
          
          for (let i = 0; i < code.length; i++) {
            let char = code[i];
            let nextChar = code[i + 1];
            
            // 处理注释
            if (!inString && !inMultiLineComment) {
              if (char === '/' && nextChar === '/') {
                inComment = true;
                formatted += char + nextChar;
                i++;
                continue;
              } else if (char === '/' && nextChar === '*') {
                inMultiLineComment = true;
                formatted += char + nextChar;
                i++;
                continue;
              }
            }
            
            // 处理注释结束
            if (inComment && char === '\n') {
              inComment = false;
              formatted += char + '  '.repeat(indentLevel);
              continue;
            } else if (inMultiLineComment && char === '*' && nextChar === '/') {
              inMultiLineComment = false;
              formatted += char + nextChar;
              i++;
              continue;
            }
            
            // 处理字符串
            if (!inComment && !inMultiLineComment) {
              if ((char === '"' || char === "'") && code[i-1] !== '\\') {
                if (!inString) {
                  inString = true;
                  stringChar = char;
                } else if (char === stringChar) {
                  inString = false;
                }
              }
            }
            
            // 处理格式化
            if (!inString && !inComment && !inMultiLineComment) {
              if (char === '(') {
                inFunctionCall++;
                formatted += char;
                if (nextChar && nextChar !== ' ' && nextChar !== ')' && nextChar !== '\n') {
                  formatted += ' ';
                }
              } else if (char === ')') {
                inFunctionCall--;
                if (nextChar && nextChar !== ' ' && nextChar !== ';' && nextChar !== '}' && nextChar !== ']') {
                  formatted += char + ' ';
                } else {
                  formatted += char;
                }
              } else if (char === '{' || char === '[') {
                formatted += char + '\n' + '  '.repeat(++indentLevel);
              } else if (char === '}' || char === ']') {
                formatted += '\n' + '  '.repeat(--indentLevel) + char;
                if (nextChar && nextChar !== ',' && nextChar !== ';' && nextChar !== '}' && nextChar !== ']') {
                  formatted += ' ';
                }
              } else if (char === ';') {
                formatted += char + '\n' + '  '.repeat(indentLevel);
              } else if (char === ',') {
                formatted += char;
                if (inFunctionCall === 0) {
                  formatted += '\n' + '  '.repeat(indentLevel);
                } else {
                  formatted += ' ';
                }
              } else if (char === ' ') {
                // 只保留有意义的空格
                if (nextChar && nextChar !== ' ' && nextChar !== '\n' && nextChar !== '\t') {
                  formatted += ' ';
                }
              } else if (char === '\n') {
                formatted += '\n' + '  '.repeat(indentLevel);
              } else {
                formatted += char;
              }
            } else {
              formatted += char;
            }
          }
          
          // 清理多余的空行
          result = formatted.replace(/\n\s*\n/g, '\n\n').trim();
        } else if (action === 'minify') {
          result = input.value
            .replace(/\s+/g, ' ')
            .replace(/\s*{/g, '{')
            .replace(/}\s*/g, '}')
            .replace(/\s*;/g, ';')
            .replace(/,\s*/g, ',')
            .replace(/\s*\(/g, '(')
            .replace(/\)\s*/g, ')')
            .replace(/\s*:/g, ':')
            .trim();
        } else if (action === 'obfuscate') {
          // 基于输入代码生成混淆版本
          let code = input.value;
          // 简单的变量名替换
          let variables = code.match(/var\s+([a-zA-Z_$][a-zA-Z0-9_$]*)/g) || [];
          let varMap = {};
          
          variables.forEach((v, i) => {
            let varName = v.replace('var ', '');
            if (!varMap[varName]) {
              varMap[varName] = '_0x' + Math.floor(Math.random() * 0xFFFF).toString(16);
            }
          });
          
          // 替换变量名
          for (let [original, obfuscated] of Object.entries(varMap)) {
            code = code.replace(new RegExp('\\b' + original + '\\b', 'g'), obfuscated);
          }
          
          // 替换字符串为数组引用
          let strings = code.match(/"[^"]*"|'[^']*'/g) || [];
          let stringMap = {};
          let stringArray = [];
          
          strings.forEach((str, i) => {
            if (!stringMap[str]) {
              stringMap[str] = i;
              stringArray.push(str);
            }
          });
          
          for (let [original, index] of Object.entries(stringMap)) {
            code = code.replace(new RegExp(original.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g'), '_0x425b[' + index + ']');
          }
          
          // 生成最终混淆代码
          result = 'var _0x425b=' + JSON.stringify(stringArray) + ';var _0x3615=function(_0x425b9c){_0x425b9c=_0x425b9c-0x0;var _0x370b7a=_0x425b[_0x425b9c];return _0x370b7a;};' + code;
        }
        break;
      case 'css':
        if (action === 'format') {
          result = input.value
            .replace(/\{/g, ' {\n  ')
            .replace(/\}/g, '\n}\n')
            .replace(/;/g, ';\n  ');
        } else if (action === 'minify') {
          result = input.value
            .replace(/\s+/g, ' ')
            .replace(/\s*{/g, '{')
            .replace(/}\s*/g, '}')
            .replace(/\s*;/g, ';')
            .replace(/\s*,/g, ',');
        }
        break;
      case 'xml':
        if (action === 'format') {
          let xml = input.value.trim();
          let formatted = '';
          let indent = 0;
          const indentStr = '  ';
          
          const tokens = [];
          let lastIndex = 0;
          
          const tempRegex = /<\?[^?]*\?>|<\!--[\s\S]*?-->|<!\[CDATA\[[\s\S]*?\]\]>|<\/[^>]+>|<[^>\/]+(?:\s+[^>]*)*\/?>/g;
          let match;
          while ((match = tempRegex.exec(xml)) !== null) {
            if (match.index > lastIndex) {
              const text = xml.slice(lastIndex, match.index);
              if (text.trim()) {
                tokens.push({ type: 'text', value: text.trim() });
              }
            }
            const tagContent = match[0];
            if (tagContent.startsWith('</')) {
              tokens.push({ type: 'close', value: tagContent });
            } else if (tagContent.startsWith('<?') || tagContent.startsWith('<!') || tagContent.startsWith('<![CDATA[')) {
              tokens.push({ type: 'special', value: tagContent });
            } else if (tagContent.endsWith('/>')) {
              tokens.push({ type: 'self-close', value: tagContent });
            } else {
              tokens.push({ type: 'open', value: tagContent });
            }
            lastIndex = match.index + tagContent.length;
          }
          
          let i = 0;
          while (i < tokens.length) {
            const token = tokens[i];
            
            if (token.type === 'open') {
              const openTagName = token.value.match(/^<([^\s>\/]+)/)?.[1];
              const nextToken = tokens[i + 1];
              const nextNextToken = tokens[i + 2];
              
              if (nextToken && nextToken.type === 'text' && nextNextToken && nextNextToken.type === 'close') {
                const closeTagName = nextNextToken.value.match(/^<\/([^\s>]+)/)?.[1];
                if (openTagName === closeTagName) {
                  formatted += '\n' + indentStr.repeat(indent) + token.value + nextToken.value + nextNextToken.value;
                  i += 3;
                  continue;
                }
              }
              
              formatted += '\n' + indentStr.repeat(indent) + token.value;
              indent++;
            } else if (token.type === 'close') {
              indent--;
              formatted += '\n' + indentStr.repeat(Math.max(0, indent)) + token.value;
            } else if (token.type === 'self-close') {
              formatted += '\n' + indentStr.repeat(indent) + token.value;
            } else if (token.type === 'special') {
              formatted += '\n' + indentStr.repeat(indent) + token.value;
            } else if (token.type === 'text') {
              formatted += token.value;
            }
            i++;
          }
          
          result = formatted.trim();
        } else if (action === 'minify') {
          result = input.value.replace(/>\s+</g, '><').replace(/\s+/g, ' ').trim();
        }
        break;
      case 'sql': {
        let sql = input.value.trim();
        
        if (action === 'minify') {
          result = sql.replace(/\s+/g, ' ').replace(/\s*([,()])\s*/g, '$1').trim();
          break;
        }
        
        sql = sql.replace(/\s+/g, ' ').trim();
        
        const stringLiterals = [];
        sql = sql.replace(/'[^']*'/g, (match) => {
          stringLiterals.push(match);
          return `__STR${stringLiterals.length - 1}__`;
        });
        
        const keywordPatterns = [
          'LEFT\\s+JOIN', 'RIGHT\\s+JOIN', 'INNER\\s+JOIN', 'OUTER\\s+JOIN', 'CROSS\\s+JOIN', 'FULL\\s+JOIN',
          'GROUP\\s+BY', 'ORDER\\s+BY',
          'INSERT\\s+INTO', 'DELETE\\s+FROM',
          'UNION\\s+ALL',
          'SELECT', 'FROM', 'WHERE', 'JOIN', 'ON',
          'AND', 'OR', 'HAVING', 'LIMIT', 'OFFSET',
          'VALUES', 'SET', 'UPDATE', 'INSERT', 'DELETE',
          'UNION', 'CREATE', 'ALTER', 'DROP'
        ];
        
        const kwPattern = keywordPatterns.join('|');
        sql = sql.replace(new RegExp('\\s+(' + kwPattern + ')\\b', 'gi'), '\n$1');
        
        sql = sql.replace(/__STR(\d+)__/g, (match, idx) => stringLiterals[parseInt(idx)]);
        
        let lines = sql.split('\n');
        let indent = 0;
        let resultLines = [];
        
        for (let line of lines) {
          line = line.trim();
          if (!line) continue;
          
          const upperLine = line.toUpperCase();
          
          if (/^SELECT\b/i.test(upperLine)) {
            resultLines.push(line);
            indent = 1;
          } else if (/^FROM\b/i.test(upperLine)) {
            indent = 0;
            resultLines.push(line);
          } else if (/^(WHERE|HAVING|LIMIT|OFFSET)\b/i.test(upperLine)) {
            indent = 0;
            resultLines.push(line);
          } else if (/^(GROUP\s+BY|ORDER\s+BY)\b/i.test(upperLine)) {
            indent = 0;
            resultLines.push(line);
          } else if (/^(LEFT\s+JOIN|RIGHT\s+JOIN|INNER\s+JOIN|OUTER\s+JOIN|CROSS\s+JOIN|FULL\s+JOIN|JOIN)\b/i.test(upperLine)) {
            indent = 0;
            resultLines.push(line);
          } else if (/^ON\b/i.test(upperLine)) {
            resultLines.push('  ' + line);
          } else if (/^(AND|OR)\b/i.test(upperLine)) {
            resultLines.push('    ' + line);
          } else if (/^(INSERT\s+INTO|UPDATE|DELETE\s+FROM)\b/i.test(upperLine)) {
            indent = 0;
            resultLines.push(line);
          } else if (/^(VALUES|SET)\b/i.test(upperLine)) {
            indent = 1;
            resultLines.push('  ' + line);
          } else if (/^UNION\b/i.test(upperLine)) {
            indent = 0;
            resultLines.push(line);
          } else {
            resultLines.push('  '.repeat(indent) + line);
          }
        }
        
        result = resultLines.join('\n');
        break;
      }
      case 'python':
        result = input.value
          .replace(/:/g, ':\n  ')
          .replace(/\n\s*\n/g, '\n\n');
        break;
      case 'ruby': {
        let rubyCode = input.value.trim();
        
        rubyCode = rubyCode.replace(/\s*\b(def|class|module)\b\s+(\w+[?!]?)/gi, '\n$1 $2');
        rubyCode = rubyCode.replace(/(def\s+\w+[?!]?\s*\([^)]*\))\s*/gi, '$1\n');
        rubyCode = rubyCode.replace(/\s*\b(if|unless|while|until|for|case|begin)\b/gi, '\n$1');
        rubyCode = rubyCode.replace(/\bend\b/gi, '\nend\n');
        rubyCode = rubyCode.replace(/\s*\b(else|elsif|rescue|ensure|when)\b/gi, '\n$1');
        rubyCode = rubyCode.replace(/\bdo\s*\|/gi, 'do |');
        rubyCode = rubyCode.replace(/\bdo\b/gi, 'do\n');
        
        let lines = rubyCode.split('\n');
        let resultRuby = '';
        let rubyIndent = 0;
        const indentStr = '  ';
        
        for (let line of lines) {
          line = line.trim();
          if (!line) continue;
          
          if (/^(end|else|elsif|rescue|ensure|when)\b/i.test(line)) {
            rubyIndent = Math.max(0, rubyIndent - 1);
          }
          
          resultRuby += indentStr.repeat(rubyIndent) + line + '\n';
          
          if (/\b(def|class|module|if|unless|while|until|for|case|begin|do)\b/i.test(line) && !/\bend\b/i.test(line)) {
            rubyIndent++;
          }
          if (/^(else|elsif|rescue|ensure|when)\b/i.test(line)) {
            rubyIndent++;
          }
        }
        result = resultRuby.trim();
        break;
      }
      case 'perl': {
        let perlCode = input.value.trim();
        
        perlCode = perlCode.replace(/\{/g, '{\n');
        perlCode = perlCode.replace(/\}/g, '\n}\n');
        perlCode = perlCode.replace(/;/g, ';\n');
        
        let lines = perlCode.split('\n');
        let resultPerl = '';
        let perlIndent = 0;
        const indentStr = '  ';
        
        for (let line of lines) {
          line = line.trim();
          if (!line) continue;
          
          if (/^}/.test(line)) {
            perlIndent = Math.max(0, perlIndent - 1);
          }
          
          resultPerl += indentStr.repeat(perlIndent) + line + '\n';
          
          if (/\{$/.test(line)) {
            perlIndent++;
          }
        }
        result = resultPerl.trim();
        break;
      }
      case 'csharp':
      case 'java':
      case 'c':
        result = input.value
          .replace(/\{/g, ' {\n  ')
          .replace(/\}/g, '\n}')
          .replace(/;/g, ';\n');
        break;
      case 'php': {
        let phpCode = input.value.trim();
        let phpLines = phpCode.split('\n');
        let resultPhp = [];
        let phpIndent = 0;
        const phpIndentStr = '  ';
        
        for (let line of phpLines) {
          line = line.trim();
          if (!line) continue;
          
          if (line.startsWith('}')) {
            phpIndent = Math.max(0, phpIndent - 1);
            resultPhp.push(phpIndentStr.repeat(phpIndent) + line);
            if (!line.endsWith('{')) {
            }
          } else if (line.endsWith('{')) {
            resultPhp.push(phpIndentStr.repeat(phpIndent) + line);
            phpIndent++;
          } else if (line.startsWith('?>')) {
            if (phpIndent > 0) phpIndent = 0;
            resultPhp.push(line);
          } else {
            resultPhp.push(phpIndentStr.repeat(phpIndent) + line);
          }
        }
        result = resultPhp.join('\n');
        break;
      }
      case 'vbscript': {
        let vbsCode = input.value.trim();
        vbsCode = vbsCode.replace(/\r?\n/g, ' ').replace(/\s+/g, ' ');
        
        vbsCode = vbsCode.replace(/\bEnd\s+If\b/gi, '§VBS_01§');
        vbsCode = vbsCode.replace(/\bEnd\s+Select\b/gi, '§VBS_02§');
        vbsCode = vbsCode.replace(/\bEnd\s+With\b/gi, '§VBS_03§');
        vbsCode = vbsCode.replace(/\bEnd\s+Sub\b/gi, '§VBS_04§');
        vbsCode = vbsCode.replace(/\bEnd\s+Function\b/gi, '§VBS_05§');
        vbsCode = vbsCode.replace(/\bEnd\s+Property\b/gi, '§VBS_06§');
        vbsCode = vbsCode.replace(/\bEnd\s+Class\b/gi, '§VBS_07§');
        vbsCode = vbsCode.replace(/\bSelect\s+Case\b/gi, '§VBS_SC§');
        vbsCode = vbsCode.replace(/\bDo\s+While\b/gi, '§VBS_DW§');
        vbsCode = vbsCode.replace(/\bDo\s+Until\b/gi, '§VBS_DU§');
        vbsCode = vbsCode.replace(/\bFor\s+Each\b/gi, '§VBS_FE§');
        vbsCode = vbsCode.replace(/\bCase\s+Else\b/gi, '§VBS_CE§');
        vbsCode = vbsCode.replace(/\bElseIf\b/gi, '§VBS_EI§');
        vbsCode = vbsCode.replace(/\bProperty\s+Get\b/gi, '§VBS_PG§');
        vbsCode = vbsCode.replace(/\bProperty\s+Let\b/gi, '§VBS_PL§');
        vbsCode = vbsCode.replace(/\bProperty\s+Set\b/gi, '§VBS_PS§');
        vbsCode = vbsCode.replace(/\bLoop\s+Until\b/gi, '§VBS_LU§');
        vbsCode = vbsCode.replace(/\bLoop\s+While\b/gi, '§VBS_LW§');
        
        vbsCode = vbsCode.replace(/\s*(?:(?:Public|Private)\s+)?(?:§VBS_PG§|§VBS_PL§|§VBS_PS§|Function|Sub)\s+\w+(?:\s*\([^)]*\))?\s*/gi, '\n$&\n');
        vbsCode = vbsCode.replace(/\s*§VBS_SC§\s+\S+\s*/gi, '\n$&\n');
        vbsCode = vbsCode.replace(/\s*(?:§VBS_DW§|§VBS_DU§)\s+.+?\s*(?=§VBS_|Do\b|For\b|If\b|While\b|Loop|Next|Wend|End\b|$)/gi, '\n$&\n');
        vbsCode = vbsCode.replace(/\s*Do\b\s*/gi, '\nDo\n');
        vbsCode = vbsCode.replace(/\s*§VBS_FE§\s+\w+\s+\w+\s*/gi, '\n$&\n');
        vbsCode = vbsCode.replace(/\s*For\s+\w+\s*=\s*.+?\s+To\s+\S+\s*/gi, '\n$&\n');
        vbsCode = vbsCode.replace(/\s*While\s+.+?\s*(?=§VBS_|Do\b|For\b|If\b|Loop|Next|Wend|End\b|$)/gi, '\n$&\n');
        vbsCode = vbsCode.replace(/\s*With\s+\S+\s*/gi, '\n$&\n');
        vbsCode = vbsCode.replace(/\s*Class\s+\w+\s*/gi, '\n$&\n');
        vbsCode = vbsCode.replace(/\s*§VBS_EI§\s+.+?\bThen\s*/gi, '\n$&\n');
        vbsCode = vbsCode.replace(/\s*Else\s*/gi, '\nElse\n');
        vbsCode = vbsCode.replace(/\bThen\s+/gi, 'Then\n');
        vbsCode = vbsCode.replace(/\s*(?:§VBS_CE§|Case)\s+\S+\s*/gi, '\n$&\n');
        vbsCode = vbsCode.replace(/\s*(?:§VBS_LU§|§VBS_LW§|Loop|Next(?:\s+\w+)?|Wend)\s*/gi, '\n$&\n');
        vbsCode = vbsCode.replace(/\s*If\s+.+?\bThen\s*/gi, '\n$&\n');
        
        vbsCode = vbsCode.replace(/§VBS_01§/gi, '\nEnd If\n');
        vbsCode = vbsCode.replace(/§VBS_02§/gi, '\nEnd Select\n');
        vbsCode = vbsCode.replace(/§VBS_03§/gi, '\nEnd With\n');
        vbsCode = vbsCode.replace(/§VBS_04§/gi, '\nEnd Sub\n');
        vbsCode = vbsCode.replace(/§VBS_05§/gi, '\nEnd Function\n');
        vbsCode = vbsCode.replace(/§VBS_06§/gi, '\nEnd Property\n');
        vbsCode = vbsCode.replace(/§VBS_07§/gi, '\nEnd Class\n');
        vbsCode = vbsCode.replace(/§VBS_SC§/gi, 'Select Case');
        vbsCode = vbsCode.replace(/§VBS_DW§/gi, 'Do While');
        vbsCode = vbsCode.replace(/§VBS_DU§/gi, 'Do Until');
        vbsCode = vbsCode.replace(/§VBS_FE§/gi, 'For Each');
        vbsCode = vbsCode.replace(/§VBS_CE§/gi, 'Case Else');
        vbsCode = vbsCode.replace(/§VBS_EI§/gi, 'ElseIf');
        vbsCode = vbsCode.replace(/§VBS_PG§/gi, 'Property Get');
        vbsCode = vbsCode.replace(/§VBS_PL§/gi, 'Property Let');
        vbsCode = vbsCode.replace(/§VBS_PS§/gi, 'Property Set');
        vbsCode = vbsCode.replace(/§VBS_LU§/gi, 'Loop Until');
        vbsCode = vbsCode.replace(/§VBS_LW§/gi, 'Loop While');
        
        let lines = vbsCode.split('\n');
        let resultVbs = '';
        let vbsIndent = 0;
        const indentStr = '  ';
        
        for (let line of lines) {
          line = line.trim();
          if (!line) continue;
          
          const upperLine = line.toUpperCase();
          
          if (/^END\s+(IF|SELECT|WITH|SUB|FUNCTION|PROPERTY|CLASS)\b/i.test(upperLine)) {
            vbsIndent = Math.max(0, vbsIndent - 1);
          } else if (/^(ELSE|ELSEIF)\b/i.test(upperLine)) {
            vbsIndent = Math.max(0, vbsIndent - 1);
          } else if (/^CASE\b/i.test(upperLine)) {
            vbsIndent = Math.max(0, vbsIndent - 1);
          } else if (/^(LOOP|NEXT|WEND)\b/i.test(upperLine)) {
            vbsIndent = Math.max(0, vbsIndent - 1);
          }
          
          resultVbs += indentStr.repeat(vbsIndent) + line + '\n';
          
          if (/^IF\b/i.test(upperLine) && /\bTHEN\s*$/i.test(upperLine)) {
            vbsIndent++;
          } else if (/^(?:(?:PUBLIC|PRIVATE)\s+)?(?:PROPERTY\s+(?:GET|LET|SET)|SUB|FUNCTION)\b/i.test(upperLine)) {
            vbsIndent++;
          } else if (/^(FOR\b|DO\b|WHILE\b|SELECT\s+CASE\b|CLASS\b|WITH\b)/i.test(upperLine)) {
            vbsIndent++;
          } else if (/^(ELSE|ELSEIF)\b/i.test(upperLine)) {
            vbsIndent++;
          } else if (/^CASE\b/i.test(upperLine)) {
            vbsIndent++;
          }
        }
        result = resultVbs.trim();
        break;
      }
      case 'html':
        if (action === 'format') {
          let html = input.value.trim();
          html = html.replace(/>\s+</g, '><');
          
          let formatted = '';
          let indent = 0;
          const indentStr = '  ';
          
          const tokens = [];
          let lastIndex = 0;
          
          const tempRegex = /<\?[^?]*\?>|<\!--[\s\S]*?-->|<!\[CDATA\[[\s\S]*?\]\]>|<\/?[a-zA-Z][a-zA-Z0-9]*(?:\s+[^>]*)*\/?>/g;
          let match;
          while ((match = tempRegex.exec(html)) !== null) {
            if (match.index > lastIndex) {
              const text = html.slice(lastIndex, match.index);
              if (text.trim()) {
                tokens.push({ type: 'text', value: text.trim() });
              }
            }
            const tagContent = match[0];
            if (tagContent.startsWith('</')) {
              tokens.push({ type: 'close', value: tagContent });
            } else if (tagContent.startsWith('<?') || tagContent.startsWith('<!') || tagContent.startsWith('<![CDATA[')) {
              tokens.push({ type: 'special', value: tagContent });
            } else if (tagContent.endsWith('/>')) {
              tokens.push({ type: 'self-close', value: tagContent });
            } else {
              tokens.push({ type: 'open', value: tagContent });
            }
            lastIndex = match.index + tagContent.length;
          }
          
          let i = 0;
          while (i < tokens.length) {
            const token = tokens[i];
            
            if (token.type === 'open') {
              const openTagName = token.value.match(/^<([^\s>\/]+)/)?.[1];
              const nextToken = tokens[i + 1];
              const nextNextToken = tokens[i + 2];
              
              if (nextToken && nextToken.type === 'text' && nextNextToken && nextNextToken.type === 'close') {
                const closeTagName = nextNextToken.value.match(/^<\/([^\s>]+)/)?.[1];
                if (openTagName === closeTagName) {
                  formatted += '\n' + indentStr.repeat(indent) + token.value + nextToken.value + nextNextToken.value;
                  i += 3;
                  continue;
                }
              }
              
              formatted += '\n' + indentStr.repeat(indent) + token.value;
              indent++;
            } else if (token.type === 'close') {
              indent--;
              formatted += '\n' + indentStr.repeat(Math.max(0, indent)) + token.value;
            } else if (token.type === 'self-close') {
              formatted += '\n' + indentStr.repeat(indent) + token.value;
            } else if (token.type === 'special') {
              formatted += '\n' + indentStr.repeat(indent) + token.value;
            } else if (token.type === 'text') {
              formatted += token.value;
            }
            i++;
          }
          
          result = formatted.trim();
        } else if (action === 'minify') {
          result = input.value.replace(/>\s+</g, '><').replace(/\s+/g, ' ').trim();
        }
        break;
      default:
        result = input.value;
    }
    
    input.value = result;
    
    if (toolId) {
      updateToolUsage(toolId);
    }
    
    showNotification('format', '格式化完成', 'success');
  } catch (e) {
    showNotification('format', '格式化失败，请检查输入: ' + e.message, 'error');
  }
}

// 清空输入
function handleClear(type) {
  switch (type) {
    case 'case':
      document.getElementById('case-input').value = '';
      clearNotification('case');
      break;
    case 'format':
      document.getElementById('format-input').value = '';
      clearNotification('format');
      break;
    case 'json':
      document.getElementById('json-input').value = '';
      clearNotification('json');
      break;
    case 'base64':
      document.getElementById('base64-input').value = '';
      clearNotification('base64');
      break;
    case 'timestamp':
      document.getElementById('timestamp-input').value = '';
      clearNotification('timestamp');
      break;
  }
  showNotification(type, '已清空', 'info');
}

// 添加示例数据
function addDemoData(toolId) {
  let input;
  if (toolId === 'case') {
    input = document.getElementById('case-input');
  } else if (toolId === 'json') {
    addJsonDemoData();
    return;
  } else {
    input = document.getElementById('format-input');
  }
  
  if (!input) {
    showNotification('format', '找不到输入框', 'error');
    return;
  }
  
  let demoData = '';
  
  switch (toolId) {
    case 'js':
      demoData = 'document.addEventListener(\'DOMContentLoaded\', function () {\n    // 示例 JSON 数据\n    var sampleJson = \'{"name": "John", "age": 30, "city": "New York"}\';\n\n    // 解析 JSON 字符串\n    var parsedData = JSON.parse(sampleJson);\n    console.log(\'Parsed JSON:\', parsedData);\n\n    // 将 JavaScript 对象转换为 JSON 字符串\n    var jsonStringifiedData = JSON.stringify(parsedData);\n    console.log(\'JSON Stringified:\', jsonStringifiedData);\n\n    // 格式化 JSON 字符串\n    var formattedJson = JSON.stringify(parsedData, null, 2);\n    console.log(\'Formatted JSON:\', formattedJson);\n\n    // 在页面上显示 JSON 数据\n    var jsonOutputElement = document.getElementById(\'jsonOutput\');\n    jsonOutputElement.innerHTML = \'<pre>\' + formattedJson + \'</pre>\';\n});';
      break;
    case 'js-obfuscate':
      demoData = 'document.addEventListener(\'DOMContentLoaded\', function () {\n    // 示例 JSON 数据\n    var sampleJson = \'{"name": "John", "age": 30, "city": "New York"}\';\n\n    // 解析 JSON 字符串\n    var parsedData = JSON.parse(sampleJson);\n    console.log(\'Parsed JSON:\', parsedData);\n\n    // 将 JavaScript 对象转换为 JSON 字符串\n    var jsonStringifiedData = JSON.stringify(parsedData);\n    console.log(\'JSON Stringified:\', jsonStringifiedData);\n\n    // 格式化 JSON 字符串\n    var formattedJson = JSON.stringify(parsedData, null, 2);\n    console.log(\'Formatted JSON:\', formattedJson);\n\n    // 在页面上显示 JSON 数据\n    var jsonOutputElement = document.getElementById(\'jsonOutput\');\n    jsonOutputElement.innerHTML = \'<pre>\' + formattedJson + \'</pre>\';\n});';
      break;
    case 'css':
      demoData = 'body { margin: 0; padding: 0; } .container { width: 100%; height: 100%; }';
      break;
    case 'xml':
      demoData = '<root><item id="1">First</item><item id="2">Second</item></root>';
      break;
    case 'sql':
      demoData = 'SELECT u.name,u.email,o.order_id,o.total FROM users u LEFT JOIN orders o ON u.id=o.user_id WHERE u.status=\'active\' AND u.created_at>\'2024-01-01\' AND o.total>(SELECT AVG(total)FROM orders WHERE status=\'completed\') ORDER BY o.total DESC LIMIT 100';
      break;
    case 'python':
      demoData = 'def hello(): print("Hello, world!") for i in range(5): print(i)';
      break;
    case 'vbscript':
      demoData = 'Function CalculateSum(a, b) If a > b Then CalculateSum = a + b Else CalculateSum = b - a End If End Function';
      break;
    case 'ruby':
      demoData = 'class Person def initialize(name, age) @name = name @age = age end def greet if @age > 18 puts "Hello, I am #{@name}" else puts "Hi, I am #{@name}" end end end';
      break;
    case 'perl':
      demoData = 'sub calculate { my ($a, $b) = @_; if ($a > $b) { return $a + $b; } else { return $b - $a; } } my $result = calculate(10, 5); print "Result: $result\n";';
      break;
    case 'csharp':
      demoData = 'using System; class Program { static void Main() { Console.WriteLine("Hello, world!"); } }';
      break;
    case 'java':
      demoData = 'public class Hello { public static void main(String[] args) { System.out.println("Hello, world!"); } }';
      break;
    case 'php':
      demoData = '<?php echo "Hello, world!"; ?>';
      break;
    case 'c':
      demoData = '#include <stdio.h> int main() { printf("Hello, world!\\n"); return 0; }';
      break;
    case 'html':
      demoData = '<html><head><title>Test</title></head><body><h1>Hello</h1><p>World</p></body></html>';
      break;
    case 'case':
      demoData = 'Hello World!';
      break;
    default:
      demoData = '';
  }
  
  input.value = demoData;
  showNotification('format', '已添加示例数据', 'info');
}

// 更新工具使用次数
function updateToolUsage(toolId) {
  toolUsage[toolId] = (toolUsage[toolId] || 0) + 1;
}

// Base64编码/解码
function handleBase64(type) {
  const input = document.getElementById('base64-input');
  
  if (type === 'demo') {
    input.value = 'Hello World! 你好世界！';
    showNotification('base64', '已添加示例数据', 'info');
    return;
  }
  
  if (!input.value) {
    showNotification('base64', '请输入文本', 'warning');
    return;
  }
  
  try {
    let result = '';
    if (type === 'encode') {
      result = btoa(unescape(encodeURIComponent(input.value)));
    } else {
      result = decodeURIComponent(escape(atob(input.value)));
    }
    input.value = result;
    updateToolUsage('base64');
    showNotification('base64', '转换完成', 'success');
  } catch (e) {
    showNotification('base64', '操作失败，请检查输入', 'error');
  }
}

// 时间戳转换（支持双向转换）
function handleTimestamp(type) {
  const input = document.getElementById('timestamp-input');
  
  if (type === 'demo') {
    input.value = '1704038400';
    showNotification('timestamp', '已添加示例数据（时间戳）', 'info');
    return;
  }
  
  if (type === 'current') {
    const now = Date.now();
    const date = new Date(now);
    const pad = (n) => String(n).padStart(2, '0');
    input.value = `当前时间戳(秒): ${Math.floor(now / 1000)}\n当前时间戳(毫秒): ${now}\n本地时间: ${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}\nUTC时间: ${date.toUTCString()}`;
    showNotification('timestamp', '已获取当前时间信息', 'success');
    return;
  }
  
  if (!input.value) {
    showNotification('timestamp', '请输入时间戳或日期', 'warning');
    return;
  }
  
  try {
    const value = input.value.trim().split('\n')[0].trim();
    const timestamp = parseInt(value);
    
    if (!isNaN(timestamp) && /^\d{10,13}$/.test(value)) {
      const ts = value.length === 10 ? timestamp * 1000 : timestamp;
      const date = new Date(ts);
      const seconds = Math.floor(ts / 1000);
      const pad = (n) => String(n).padStart(2, '0');
      input.value = `时间戳(秒): ${seconds}\n时间戳(毫秒): ${ts}\n本地时间: ${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}\nUTC时间: ${date.toUTCString()}\nISO格式: ${date.toISOString()}`;
      updateToolUsage('timestamp');
      showNotification('timestamp', '时间戳 → 日期 转换成功', 'success');
    } else {
      const date = new Date(value);
      if (!isNaN(date.getTime())) {
        const ms = date.getTime();
        const seconds = Math.floor(ms / 1000);
        const pad = (n) => String(n).padStart(2, '0');
        input.value = `输入日期: ${value}\n时间戳(秒): ${seconds}\n时间戳(毫秒): ${ms}\n本地时间: ${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}\nUTC时间: ${date.toUTCString()}\nISO格式: ${date.toISOString()}`;
        updateToolUsage('timestamp');
        showNotification('timestamp', '日期 → 时间戳 转换成功', 'success');
      } else {
        showNotification('timestamp', '请输入有效的时间戳(10-13位数字)或日期(如: 2024-01-01 00:00:00)', 'error');
      }
    }
  } catch (e) {
    showNotification('timestamp', '操作失败: ' + e.message, 'error');
  }
}

// 处理 JSON 操作
function handleJson(action) {
  const input = document.getElementById('json-input');
  const value = input.value.trim();
  
  if (!value) {
    showNotification('json', '请输入 JSON 数据', 'warning');
    return;
  }
  
  try {
    let result = '';
    
    switch (action) {
      case 'format':
        result = JSON.stringify(JSON.parse(value), null, 2);
        break;
      case 'minify':
        result = JSON.stringify(JSON.parse(value));
        break;
      case 'validate':
        JSON.parse(value);
        updateToolUsage(currentJsonTool);
        showNotification('json', 'JSON 格式正确', 'success');
        return;
      case 'escape':
        result = JSON.stringify(value);
        break;
      case 'unescape':
        // 更直接的反转义实现
        try {
          // 首先尝试直接解析（适用于完整的 JSON 字符串）
          result = JSON.parse(value);
        } catch (e1) {
          try {
            // 尝试将输入作为字符串字面量解析
            result = JSON.parse(`"${value}"`);
          } catch (e2) {
            // 如果都失败，手动替换常见转义序列
            result = value.replace(/\\n/g, '\n')
                         .replace(/\\r/g, '\r')
                         .replace(/\\t/g, '\t')
                         .replace(/\\b/g, '\b')
                         .replace(/\\f/g, '\f')
                         .replace(/\\"/g, '"')
                         .replace(/\\'/g, "'")
                         .replace(/\\\\/g, '\\');
          }
        }
        break;
      case 'toCsv':
        result = jsonToCsv(value);
        break;
      case 'fromCsv':
        result = csvToJson(value);
        break;
      case 'toXml':
        result = jsonToXml(value);
        break;
      case 'fromXml':
        result = xmlToJson(value);
        break;
      case 'toYaml':
        result = jsonToYaml(value);
        break;
      case 'fromYaml':
        result = yamlToJson(value);
        break;
      default:
        showNotification('json', '未知操作', 'error');
        return;
    }
    
    input.value = result;
    updateToolUsage(currentJsonTool);
    showNotification('json', '操作成功', 'success');
  } catch (error) {
    showNotification('json', 'JSON 操作失败: ' + error.message, 'error');
  }
}

// JSON 转 CSV
function jsonToCsv(jsonStr) {
  const data = JSON.parse(jsonStr);
  const isArray = Array.isArray(data);
  const items = isArray ? data : [data];
  
  if (items.length === 0) return '';
  
  const headers = Object.keys(items[0]);
  const csvContent = [
    headers.join(','),
    ...items.map(item => 
      headers.map(header => {
        const value = item[header];
        const isString = typeof value === 'string';
        return isString ? `"${value.replace(/"/g, '""')}"` : value;
      }).join(',')
    )
  ].join('\n');
  
  return csvContent;
}

// JSON 转 XML
function jsonToXml(jsonStr) {
  const data = JSON.parse(jsonStr);
  let xml = '<?xml version="1.0" encoding="UTF-8"?><root>';
  
  function sanitizeTagName(name) {
    let tag = String(name).replace(/[^a-zA-Z0-9_\-\.]/g, '_');
    if (/^[0-9\-\.]/.test(tag)) tag = '_' + tag;
    if (tag.length === 0) tag = '_empty';
    return tag;
  }

  function escapeXml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&apos;');
  }

  function convertToXml(obj, parentTag) {
    for (const [key, value] of Object.entries(obj)) {
      const tag = sanitizeTagName(key);
      if (Array.isArray(value)) {
        value.forEach(item => {
          xml += `<${tag}>`;
          if (typeof item === 'object' && item !== null) {
            convertToXml(item, tag);
          } else {
            xml += valueToString(item);
          }
          xml += `</${tag}>`;
        });
      } else if (typeof value === 'object' && value !== null) {
        xml += `<${tag}>`;
        convertToXml(value, tag);
        xml += `</${tag}>`;
      } else {
        xml += `<${tag}>${valueToString(value)}</${tag}>`;
      }
    }
  }
  
  function valueToString(value) {
    if (value === null) return 'null';
    if (typeof value === 'string') return escapeXml(value);
    return escapeXml(String(value));
  }
  
  convertToXml(data, 'root');
  xml += '</root>';
  return xml;
}

// JSON 转 YAML
function jsonToYaml(jsonStr) {
  const data = JSON.parse(jsonStr);
  let yaml = '';
  
  function convertToYaml(obj, indent = 0) {
    const spaces = '  '.repeat(indent);
    
    if (Array.isArray(obj)) {
      obj.forEach(item => {
        if (typeof item === 'object' && item !== null) {
          yaml += `${spaces}-\n`;
          convertToYaml(item, indent + 1);
        } else {
          yaml += `${spaces}- ${valueToString(item)}\n`;
        }
      });
    } else if (typeof obj === 'object' && obj !== null) {
      for (const [key, value] of Object.entries(obj)) {
        if (typeof value === 'object' && value !== null) {
          yaml += `${spaces}${key}:\n`;
          convertToYaml(value, indent + 1);
        } else {
          yaml += `${spaces}${key}: ${valueToString(value)}\n`;
        }
      }
    }
  }
  
  function valueToString(value) {
    if (value === null) return 'null';
    if (typeof value === 'string') return `"${value}"`;
    return String(value);
  }
  
  convertToYaml(data);
  return yaml;
}

function csvToJson(csvStr) {
  const lines = csvStr.split('\n').filter(line => line.trim());
  if (lines.length < 2) throw new Error('CSV 数据至少需要表头行和一行数据');

  function parseCsvLine(line) {
    const result = [];
    let current = '';
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (inQuotes) {
        if (ch === '"') {
          if (i + 1 < line.length && line[i + 1] === '"') {
            current += '"';
            i++;
          } else {
            inQuotes = false;
          }
        } else {
          current += ch;
        }
      } else {
        if (ch === '"') {
          inQuotes = true;
        } else if (ch === ',') {
          result.push(current.trim());
          current = '';
        } else {
          current += ch;
        }
      }
    }
    result.push(current.trim());
    return result;
  }

  const headers = parseCsvLine(lines[0]);
  const items = [];
  for (let i = 1; i < lines.length; i++) {
    const values = parseCsvLine(lines[i]);
    const item = {};
    headers.forEach((header, idx) => {
      let val = values[idx] || '';
      if (val === 'true') val = true;
      else if (val === 'false') val = false;
      else if (val === 'null') val = null;
      else if (val !== '' && !isNaN(val) && val.trim() !== '') val = Number(val);
      item[header] = val;
    });
    items.push(item);
  }

  return JSON.stringify(items, null, 2);
}

function xmlToJson(xmlStr) {
  function parseNode(node) {
    if (node.nodeType === 3) return node.textContent.trim();

    if (!node.children || node.children.length === 0) {
      const text = node.textContent.trim();
      if (text === 'true') return true;
      if (text === 'false') return false;
      if (text === 'null') return null;
      if (text !== '' && !isNaN(text)) return Number(text);
      return text;
    }

    const result = {};
    const childNames = {};
    for (const child of node.children) {
      const name = child.nodeName;
      childNames[name] = (childNames[name] || 0) + 1;
    }

    for (const child of node.children) {
      const name = child.nodeName;
      const value = parseNode(child);
      if (childNames[name] > 1) {
        if (!result[name]) result[name] = [];
        result[name].push(value);
      } else {
        result[name] = value;
      }
    }
    return result;
  }

  const parser = new DOMParser();
  const doc = parser.parseFromString(xmlStr, 'text/xml');
  const errorNode = doc.querySelector('parsererror');
  if (errorNode) throw new Error('XML 解析失败: ' + errorNode.textContent);

  const root = doc.documentElement;
  const json = parseNode(root);
  return JSON.stringify(json, null, 2);
}

function yamlToJson(yamlStr) {
  function parseValue(val) {
    val = val.trim();
    if (val === 'true') return true;
    if (val === 'false') return false;
    if (val === 'null' || val === '~' || val === '') return null;
    if (val.startsWith('"') && val.endsWith('"')) return val.slice(1, -1);
    if (val.startsWith("'") && val.endsWith("'")) return val.slice(1, -1);
    if (!isNaN(val) && val !== '') return Number(val);
    return val;
  }

  function getIndent(line) {
    const match = line.match(/^(\s*)/);
    return match ? match[1].length : 0;
  }

  function parseBlock(lines, startIdx, baseIndent) {
    const result = {};
    let i = startIdx;

    while (i < lines.length) {
      const line = lines[i];
      if (line.trim() === '' || line.trim().startsWith('#')) { i++; continue; }
      const indent = getIndent(line);
      if (indent < baseIndent) break;

      const trimmed = line.trim();

      if (trimmed.startsWith('- ')) {
        return parseArray(lines, i, indent);
      }

      const colonIdx = trimmed.indexOf(':');
      if (colonIdx === -1) { i++; continue; }

      const key = trimmed.substring(0, colonIdx).trim();
      const afterColon = trimmed.substring(colonIdx + 1).trim();

      if (afterColon === '' || afterColon === '|' || afterColon === '>') {
        if (i + 1 < lines.length && getIndent(lines[i + 1]) > indent) {
          i++;
          const childResult = parseBlock(lines, i, getIndent(lines[i]));
          result[key] = childResult;
          while (i < lines.length && getIndent(lines[i]) >= getIndent(lines[i - 1]) && lines[i].trim() !== '') {
            i++;
          }
          if (i < lines.length && lines[i].trim() === '') i++;
          continue;
        } else {
          result[key] = null;
          i++;
          continue;
        }
      }

      result[key] = parseValue(afterColon);
      i++;
    }

    return result;
  }

  function parseArray(lines, startIdx, baseIndent) {
    const result = [];
    let i = startIdx;

    while (i < lines.length) {
      const line = lines[i];
      if (line.trim() === '' || line.trim().startsWith('#')) { i++; continue; }
      const indent = getIndent(line);
      if (indent < baseIndent) break;

      const trimmed = line.trim();
      if (!trimmed.startsWith('-')) break;

      const afterDash = trimmed.substring(1).trim();

      if (afterDash === '') {
        if (i + 1 < lines.length && getIndent(lines[i + 1]) > indent) {
          i++;
          const childIndent = getIndent(lines[i]);
          const childResult = parseBlock(lines, i, childIndent);
          result.push(childResult);
          while (i < lines.length && (lines[i].trim() === '' || getIndent(lines[i]) >= childIndent)) {
            i++;
          }
          continue;
        }
        result.push(null);
        i++;
        continue;
      }

      if (afterDash.includes(':')) {
        const colonIdx = afterDash.indexOf(':');
        const key = afterDash.substring(0, colonIdx).trim();
        const afterColon = afterDash.substring(colonIdx + 1).trim();

        if (afterColon === '') {
          const obj = {};
          if (i + 1 < lines.length && getIndent(lines[i + 1]) > indent) {
            i++;
            const childIndent = getIndent(lines[i]);
            const childResult = parseBlock(lines, i, childIndent);
            obj[key] = childResult;
            result.push(obj);
            while (i < lines.length && (lines[i].trim() === '' || getIndent(lines[i]) >= childIndent)) {
              i++;
            }
          } else {
            obj[key] = null;
            result.push(obj);
            i++;
          }
        } else {
          const obj = {};
          obj[key] = parseValue(afterColon);
          result.push(obj);
          i++;
        }
        continue;
      }

      result.push(parseValue(afterDash));
      i++;
    }

    return result;
  }

  const lines = yamlStr.split('\n');
  const result = parseBlock(lines, 0, 0);
  return JSON.stringify(result, null, 2);
}

// 添加 JSON 示例数据
function addJsonDemoData() {
  const input = document.getElementById('json-input');
  input.value = '{"name":"John Doe","age":30,"email":"john@example.com","address":{"street":"123 Main St","city":"New York","state":"NY","zip":"10001"},"hobbies":["reading","coding","hiking"],"isActive":true,"lastLogin":"2023-12-01T10:30:00Z"}';
  showNotification('json', '已添加示例数据', 'info');
}
