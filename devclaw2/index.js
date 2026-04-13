// 全局变量
let activeTab = 0;
let currentFormatTool = 'js';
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

// 全局变量
let currentJsonTool = 'json-format';

// 初始化
window.onload = function() {
  initTabs();
  initFormatTabs();
  initJsonTabs();
};

// 初始化标签切换
function initTabs() {
  const tabs = document.querySelectorAll('.tabs button');
  tabs.forEach((tab, index) => {
    tab.addEventListener('click', () => {
      setActiveTab(index);
    });
  });
}

// 初始化格式化工具标签
function initFormatTabs() {
  const formatTabs = document.querySelectorAll('#format-tabs button');
  formatTabs.forEach(tab => {
    tab.addEventListener('click', () => {
      const toolId = tab.getAttribute('data-tool');
      setFormatTool(toolId);
    });
  });
}

// 初始化 JSON 工具标签
function initJsonTabs() {
  const jsonTabs = document.querySelectorAll('#json-tabs button');
  jsonTabs.forEach(tab => {
    tab.addEventListener('click', () => {
      const toolId = tab.getAttribute('data-tool');
      setJsonTool(toolId);
    });
  });
}

// 设置激活标签
function setActiveTab(index) {
  // 更新标签状态
  const tabs = document.querySelectorAll('.tabs button');
  tabs.forEach((tab, i) => {
    tab.classList.toggle('active', i === index);
  });
  
  // 更新内容显示
  const tabContents = document.querySelectorAll('.tab-content');
  tabContents.forEach((content, i) => {
    content.style.display = i === index ? 'block' : 'none';
  });
  
  activeTab = index;
}

// 设置格式化工具
function setFormatTool(toolId) {
  // 更新工具标签状态
  const formatTabs = document.querySelectorAll('#format-tabs button');
  formatTabs.forEach(tab => {
    tab.classList.toggle('active', tab.getAttribute('data-tool') === toolId);
  });
  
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
  // 更新工具标签状态
  const jsonTabs = document.querySelectorAll('#json-tabs button');
  jsonTabs.forEach(tab => {
    tab.classList.toggle('active', tab.getAttribute('data-tool') === toolId);
  });
  
  currentJsonTool = toolId;
}

// 更新 JSON 按钮
function updateJsonButtons(toolId) {
  const buttonGroup = document.getElementById('json-buttons');
  let buttons = '';
  
  switch (toolId) {
    case 'json-format':
      buttons = `
        <button class="primary" onclick="handleJson('format')">格式化</button>
        <button onclick="handleJson('minify')">压缩</button>
        <button onclick="handleClear('json')">清空</button>
        <button onclick="addJsonDemoData()">示例数据</button>
        <button onclick="copyToClipboard('json')">复制</button>
      `;
      break;
    case 'json-validate':
      buttons = `
        <button class="primary" onclick="handleJson('validate')">校验</button>
        <button onclick="handleClear('json')">清空</button>
        <button onclick="addJsonDemoData()">示例数据</button>
        <button onclick="copyToClipboard('json')">复制</button>
      `;
      break;
    case 'json-escape':
      buttons = `
        <button class="primary" onclick="handleJson('escape')">转义</button>
        <button onclick="handleJson('unescape')">反转义</button>
        <button onclick="handleClear('json')">清空</button>
        <button onclick="addJsonDemoData()">示例数据</button>
        <button onclick="copyToClipboard('json')">复制</button>
      `;
      break;
    case 'json-convert':
      buttons = `
        <button class="primary" onclick="handleJson('toCsv')">转 CSV</button>
        <button onclick="handleJson('toXml')">转 XML</button>
        <button onclick="handleJson('toYaml')">转 YAML</button>
        <button onclick="handleClear('json')">清空</button>
        <button onclick="addJsonDemoData()">示例数据</button>
        <button onclick="copyToClipboard('json')">复制</button>
      `;
      break;
    default:
      buttons = `
        <button class="primary" onclick="handleJson('format')">格式化</button>
        <button onclick="handleJson('minify')">压缩</button>
        <button onclick="handleJson('validate')">校验</button>
        <button onclick="handleJson('escape')">转义</button>
        <button onclick="handleJson('unescape')">反转义</button>
        <button onclick="handleClear('json')">清空</button>
        <button onclick="addJsonDemoData()">示例数据</button>
        <button onclick="copyToClipboard('json')">复制</button>
      `;
  }
  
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
    case 'python':
      buttons = `
        <button class="primary" onclick="handleFormat('python', 'format', 'python')">格式化</button>
        <button onclick="handleClear('format')">清空</button>
        <button onclick="addDemoData('python')">示例数据</button>
        <button onclick="copyToClipboard('format')">复制</button>
      `;
      break;
    case 'vbscript':
      buttons = `
        <button class="primary" onclick="handleFormat('vbscript', 'format', 'vbscript')">格式化</button>
        <button onclick="handleClear('format')">清空</button>
        <button onclick="addDemoData('vbscript')">示例数据</button>
        <button onclick="copyToClipboard('format')">复制</button>
      `;
      break;
    case 'ruby':
      buttons = `
        <button class="primary" onclick="handleFormat('ruby', 'format', 'ruby')">格式化</button>
        <button onclick="handleClear('format')">清空</button>
        <button onclick="addDemoData('ruby')">示例数据</button>
        <button onclick="copyToClipboard('format')">复制</button>
      `;
      break;
    case 'perl':
      buttons = `
        <button class="primary" onclick="handleFormat('perl', 'format', 'perl')">格式化</button>
        <button onclick="handleClear('format')">清空</button>
        <button onclick="addDemoData('perl')">示例数据</button>
        <button onclick="copyToClipboard('format')">复制</button>
      `;
      break;
    case 'csharp':
      buttons = `
        <button class="primary" onclick="handleFormat('csharp', 'format', 'csharp')">格式化</button>
        <button onclick="handleClear('format')">清空</button>
        <button onclick="addDemoData('csharp')">示例数据</button>
        <button onclick="copyToClipboard('format')">复制</button>
      `;
      break;
    case 'java':
      buttons = `
        <button class="primary" onclick="handleFormat('java', 'format', 'java')">格式化</button>
        <button onclick="handleClear('format')">清空</button>
        <button onclick="addDemoData('java')">示例数据</button>
        <button onclick="copyToClipboard('format')">复制</button>
      `;
      break;
    case 'php':
      buttons = `
        <button class="primary" onclick="handleFormat('php', 'format', 'php')">格式化</button>
        <button onclick="handleClear('format')">清空</button>
        <button onclick="addDemoData('php')">示例数据</button>
        <button onclick="copyToClipboard('format')">复制</button>
      `;
      break;
    case 'c':
      buttons = `
        <button class="primary" onclick="handleFormat('c', 'format', 'c')">格式化</button>
        <button onclick="handleClear('format')">清空</button>
        <button onclick="addDemoData('c')">示例数据</button>
        <button onclick="copyToClipboard('format')">复制</button>
      `;
      break;
    default:
      buttons = `
        <button class="primary" onclick="handleFormat('js', 'format', 'js')">格式化</button>
        <button onclick="handleFormat('js', 'minify', 'js')">压缩</button>
        <button onclick="handleClear('format')">清空</button>
        <button onclick="addDemoData('js')">示例数据</button>
        <button onclick="copyToClipboard('format')">复制</button>
      `;
  }
  
  buttonGroup.innerHTML = buttons;
}

// 更新输入框占位符
function updateInputPlaceholder(toolId) {
  const input = document.getElementById('format-input');
  switch (toolId) {
    case 'js':
      input.placeholder = '输入JS';
      break;
    case 'js-obfuscate':
      input.placeholder = '输入JS';
      break;
    case 'css':
      input.placeholder = '输入CSS';
      break;
    case 'xml':
      input.placeholder = '输入XML';
      break;
    case 'sql':
      input.placeholder = '输入SQL';
      break;
    case 'python':
      input.placeholder = '输入Python';
      break;
    case 'vbscript':
      input.placeholder = '输入VBScript';
      break;
    case 'ruby':
      input.placeholder = '输入Ruby';
      break;
    case 'perl':
      input.placeholder = '输入Perl';
      break;
    case 'csharp':
      input.placeholder = '输入C#';
      break;
    case 'java':
      input.placeholder = '输入Java';
      break;
    case 'php':
      input.placeholder = '输入PHP';
      break;
    case 'c':
      input.placeholder = '输入C语言';
      break;
    default:
      input.placeholder = '输入代码';
  }
}

// 显示提示消息
function showSnackbar(message) {
  const snackbar = document.getElementById('snackbar');
  snackbar.textContent = message;
  snackbar.style.display = 'block';
  
  setTimeout(() => {
    snackbar.style.display = 'none';
  }, 3000);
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
        showSnackbar('已复制到剪贴板');
      })
      .catch(err => {
        showSnackbar('复制失败');
      });
  }
}

// 大小写转换
function handleCaseConvert(type) {
  const input = document.getElementById('case-input');
  const value = input.value;
  
  if (!value) {
    showSnackbar('请输入文本');
    return;
  }
  
  let result = '';
  switch (type) {
    case 'uppercase':
      result = value.toUpperCase();
      break;
    case 'lowercase':
      result = value.toLowerCase();
      break;
    case 'capitalize':
      result = value.charAt(0).toUpperCase() + value.slice(1).toLowerCase();
      break;
  }
  
  input.value = result;
  showSnackbar('转换完成');
}

// 格式化处理
function handleFormat(type, action, toolId) {
  const input = document.getElementById('format-input');
  
  if (!input.value) {
    showSnackbar('请输入代码');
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
            
            // 处理字符串
            if (!inComment && !inMultiLineComment) {
              if (!inString && (char === '"' || char === "'")) {
                inString = true;
                stringChar = char;
                formatted += char;
              } else if (inString && char === stringChar && code[i - 1] !== '\\') {
                inString = false;
                formatted += char;
              } else {
                formatted += char;
              }
            } else {
              formatted += char;
            }
            
            // 处理注释
            if (!inString && !inMultiLineComment) {
              if (char === '/' && nextChar === '/') {
                inComment = true;
                i++;
              }
            } else if (!inString && inComment && char === '\n') {
              inComment = false;
            } else if (!inString && !inComment) {
              if (char === '/' && nextChar === '*') {
                inMultiLineComment = true;
                i++;
              }
            } else if (!inString && inMultiLineComment && char === '*' && nextChar === '/') {
              inMultiLineComment = false;
              i++;
            }
            
            // 处理括号和缩进
            if (!inString && !inComment && !inMultiLineComment) {
              if (char === '(') {
                inFunctionCall++;
              } else if (char === ')') {
                inFunctionCall--;
              } else if (char === '{' || char === '[') {
                indentLevel++;
              } else if (char === '}' || char === ']') {
                indentLevel--;
              }
            }
          }
          
          // 重新处理代码，添加正确的缩进和换行
          formatted = '';
          indentLevel = 0;
          inString = false;
          stringChar = '';
          inComment = false;
          inMultiLineComment = false;
          inFunctionCall = 0;
          
          for (let i = 0; i < code.length; i++) {
            let char = code[i];
            let nextChar = code[i + 1];
            
            // 处理字符串
            if (!inComment && !inMultiLineComment) {
              if (!inString && (char === '"' || char === "'")) {
                inString = true;
                stringChar = char;
                formatted += char;
              } else if (inString && char === stringChar && code[i - 1] !== '\\') {
                inString = false;
                formatted += char;
              } else {
                formatted += char;
              }
            } else {
              formatted += char;
            }
            
            // 处理注释
            if (!inString && !inMultiLineComment) {
              if (char === '/' && nextChar === '/') {
                inComment = true;
                i++;
              }
            } else if (!inString && inComment && char === '\n') {
              inComment = false;
              formatted += '  '.repeat(indentLevel);
            } else if (!inString && !inComment) {
              if (char === '/' && nextChar === '*') {
                inMultiLineComment = true;
                i++;
              }
            } else if (!inString && inMultiLineComment && char === '*' && nextChar === '/') {
              inMultiLineComment = false;
              i++;
            }
            
            // 处理括号和缩进
            if (!inString && !inComment && !inMultiLineComment) {
              if (char === '(') {
                inFunctionCall++;
              } else if (char === ')') {
                inFunctionCall--;
              } else if (char === '{' || char === '[') {
                formatted += '\n' + '  '.repeat(++indentLevel);
              } else if (char === '}' || char === ']') {
                formatted = formatted.trimEnd() + '\n' + '  '.repeat(--indentLevel) + char;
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
              }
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
          
          variables.forEach(variable => {
            const varName = variable.replace('var ', '');
            if (!varMap[varName]) {
              varMap[varName] = '_' + Math.random().toString(36).substr(2, 9);
            }
          });
          
          // 替换变量名
          for (const [oldVar, newVar] of Object.entries(varMap)) {
            code = code.replace(new RegExp('\\b' + oldVar + '\\b', 'g'), newVar);
          }
          
          // 压缩代码
          code = code
            .replace(/\s+/g, ' ')
            .replace(/\s*{/g, '{')
            .replace(/}\s*/g, '}')
            .replace(/\s*;/g, ';')
            .replace(/,\s*/g, ',')
            .trim();
          
          result = code;
        }
        break;
      case 'css':
        if (action === 'format') {
          // 简单的 CSS 格式化
          result = input.value
            .replace(/\s*{/g, ' {\n  ')
            .replace(/}/g, '\n}\n')
            .replace(/,/g, ',\n')
            .replace(/;/g, ';\n  ')
            .replace(/\n\s*\n/g, '\n')
            .trim();
        } else if (action === 'minify') {
          result = input.value
            .replace(/\s+/g, ' ')
            .replace(/\s*{/g, '{')
            .replace(/}\s*/g, '}')
            .replace(/\s*;/g, ';')
            .replace(/,\s*/g, ',')
            .trim();
        }
        break;
      case 'xml':
        if (action === 'format') {
          // 简单的 XML 格式化
          let indentLevel = 0;
          let formatted = '';
          let inTag = false;
          
          for (let i = 0; i < input.value.length; i++) {
            const char = input.value[i];
            
            if (char === '<' && input.value[i + 1] !== '/') {
              formatted += '\n' + '  '.repeat(indentLevel);
              inTag = true;
              indentLevel++;
            } else if (char === '>' && inTag) {
              inTag = false;
            } else if (char === '<' && input.value[i + 1] === '/') {
              indentLevel--;
              formatted += '\n' + '  '.repeat(indentLevel);
            }
            
            formatted += char;
          }
          
          result = formatted.trim();
        } else if (action === 'minify') {
          result = input.value
            .replace(/\s+/g, ' ')
            .replace(/\s*<\s*/g, '<')
            .replace(/\s*>\s*/g, '>')
            .trim();
        }
        break;
      case 'sql':
        if (action === 'format') {
          // 简单的 SQL 格式化
          result = input.value
            .replace(/SELECT/g, '\nSELECT')
            .replace(/FROM/g, '\nFROM')
            .replace(/WHERE/g, '\nWHERE')
            .replace(/JOIN/g, '\nJOIN')
            .replace(/GROUP BY/g, '\nGROUP BY')
            .replace(/ORDER BY/g, '\nORDER BY')
            .replace(/LIMIT/g, '\nLIMIT')
            .replace(/,/g, ',\n  ')
            .trim();
        } else if (action === 'minify') {
          result = input.value
            .replace(/\s+/g, ' ')
            .trim();
        }
        break;
      case 'python':
        // 简单的 Python 格式化
        result = input.value
          .replace(/:\s*\n/g, ':\n  ')
          .replace(/\n\s*\n/g, '\n\n')
          .trim();
        break;
      case 'vbscript':
        // 简单的 VBScript 格式化
        result = input.value
          .replace(/Function\s+/g, 'Function ')
          .replace(/End\s+Function/g, 'End Function')
          .replace(/\n\s*\n/g, '\n\n')
          .trim();
        break;
      case 'ruby':
        // 简单的 Ruby 格式化
        result = input.value
          .replace(/def\s+/g, 'def ')
          .replace(/end\s*/g, 'end')
          .replace(/\n\s*\n/g, '\n\n')
          .trim();
        break;
      case 'perl':
        // 简单的 Perl 格式化
        result = input.value
          .replace(/sub\s+/g, 'sub ')
          .replace(/}\s*;/g, '};')
          .replace(/\n\s*\n/g, '\n\n')
          .trim();
        break;
      case 'csharp':
        // 简单的 C# 格式化
        result = input.value
          .replace(/\s*{/g, ' {\n  ')
          .replace(/}/g, '\n}')
          .replace(/;\s*/g, ';\n  ')
          .replace(/\n\s*\n/g, '\n\n')
          .trim();
        break;
      case 'java':
        // 简单的 Java 格式化
        result = input.value
          .replace(/\s*{/g, ' {\n  ')
          .replace(/}/g, '\n}')
          .replace(/;\s*/g, ';\n  ')
          .replace(/\n\s*\n/g, '\n\n')
          .trim();
        break;
      case 'php':
        // 简单的 PHP 格式化
        result = input.value
          .replace(/\s*{/g, ' {\n  ')
          .replace(/}/g, '\n}')
          .replace(/;\s*/g, ';\n  ')
          .replace(/\n\s*\n/g, '\n\n')
          .trim();
        break;
      case 'c':
        // 简单的 C 语言格式化
        result = input.value
          .replace(/\s*{/g, ' {\n  ')
          .replace(/}/g, '\n}')
          .replace(/;\s*/g, ';\n  ')
          .replace(/\n\s*\n/g, '\n\n')
          .trim();
        break;
      default:
        result = input.value;
    }
    
    input.value = result;
    
    if (toolId) {
      updateToolUsage(toolId);
      sortFormatTools();
    }
    
    showSnackbar('格式化完成');
  } catch (e) {
    showSnackbar('格式化失败，请检查输入');
  }
}

// 清空输入
function handleClear(type) {
  switch (type) {
    case 'case':
      document.getElementById('case-input').value = '';
      break;
    case 'format':
      document.getElementById('format-input').value = '';
      break;
    case 'json':
      document.getElementById('json-input').value = '';
      break;
    case 'base64':
      document.getElementById('base64-input').value = '';
      break;
    case 'timestamp':
      document.getElementById('timestamp-input').value = '';
      break;
  }
  showSnackbar('已清空');
}

// 添加示例数据
function addDemoData(toolId) {
  const input = document.getElementById('format-input');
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
      demoData = 'SELECT * FROM users WHERE id = 1 AND name = "John"';
      break;
    case 'python':
      demoData = 'def hello(): print("Hello, world!") for i in range(5): print(i)';
      break;
    case 'vbscript':
      demoData = 'Function Hello() MsgBox "Hello, world!" End Function';
      break;
    case 'ruby':
      demoData = 'def hello puts "Hello, world!" end hello()';
      break;
    case 'perl':
      demoData = 'sub hello { print "Hello, world!\n" } hello();';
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
      demoData = '#include <stdio.h> int main() { printf("Hello, world!\n"); return 0; }';
      break;
    default:
      demoData = '';
  }
  
  input.value = demoData;
  showSnackbar('已添加示例数据');
}

// 更新工具使用次数
function updateToolUsage(toolId) {
  toolUsage[toolId] = (toolUsage[toolId] || 0) + 1;
}

// 排序格式化工具
function sortFormatTools() {
  const formatTabs = document.getElementById('format-tabs');
  const buttons = Array.from(formatTabs.querySelectorAll('button'));
  
  // 按使用次数排序
  buttons.sort((a, b) => {
    const toolA = a.getAttribute('data-tool');
    const toolB = b.getAttribute('data-tool');
    const usageA = toolUsage[toolA] || 0;
    const usageB = toolUsage[toolB] || 0;
    return usageB - usageA;
  });
  
  // 重新排列按钮
  buttons.forEach(button => {
    formatTabs.appendChild(button);
  });
  
  // 保持当前工具激活状态
  buttons.forEach(button => {
    button.classList.toggle('active', button.getAttribute('data-tool') === currentFormatTool);
  });
}

// Base64编码/解码
function handleBase64(type) {
  const input = document.getElementById('base64-input');
  
  if (!input.value) {
    showSnackbar('请输入文本');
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
    showSnackbar('转换完成');
  } catch (e) {
    showSnackbar('操作失败，请检查输入');
  }
}

// 时间戳转换
function handleTimestamp(type) {
  const input = document.getElementById('timestamp-input');
  
  if (type === 'current') {
    const now = Date.now();
    input.value = now.toString();
    showSnackbar('已获取当前时间戳');
  } else if (input.value) {
    try {
      const timestamp = parseInt(input.value);
      if (!isNaN(timestamp)) {
        input.value = new Date(timestamp).toLocaleString();
        showSnackbar('转换完成');
      } else {
        showSnackbar('请输入有效的时间戳');
      }
    } catch (e) {
      showSnackbar('操作失败，请检查输入');
    }
  } else {
    showSnackbar('请输入时间戳');
  }
}

// 处理 JSON 操作
function handleJson(action) {
  const input = document.getElementById('json-input');
  const value = input.value.trim();
  
  if (!value) {
    showSnackbar('请输入 JSON 数据');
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
        showSnackbar('JSON 格式正确');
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
      case 'toXml':
        result = jsonToXml(value);
        break;
      case 'toYaml':
        result = jsonToYaml(value);
        break;
      default:
        showSnackbar('未知操作');
        return;
    }
    
    input.value = result;
    showSnackbar('操作成功');
  } catch (error) {
    showSnackbar('错误: ' + error.message);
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
  
  function convertToXml(obj, parentTag) {
    for (const [key, value] of Object.entries(obj)) {
      if (Array.isArray(value)) {
        value.forEach(item => {
          xml += `<${key}>`;
          if (typeof item === 'object' && item !== null) {
            convertToXml(item, key);
          } else {
            xml += valueToString(item);
          }
          xml += `</${key}>`;
        });
      } else if (typeof value === 'object' && value !== null) {
        xml += `<${key}>`;
        convertToXml(value, key);
        xml += `</${key}>`;
      } else {
        xml += `<${key}>${valueToString(value)}</${key}>`;
      }
    }
  }
  
  function valueToString(value) {
    if (value === null) return 'null';
    if (typeof value === 'string') return value;
    return String(value);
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

// 添加 JSON 示例数据
function addJsonDemoData() {
  const input = document.getElementById('json-input');
  const demoData = {
    name: "John Doe",
    age: 30,
    email: "john@example.com",
    address: {
      street: "123 Main St",
      city: "New York",
      state: "NY",
      zip: "10001"
    },
    hobbies: ["reading", "coding", "hiking"],
    isActive: true,
    lastLogin: "2023-12-01T10:30:00Z"
  };
  input.value = JSON.stringify(demoData, null, 2);
  showSnackbar('已添加示例数据');
}