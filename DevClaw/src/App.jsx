import React, { useState, useEffect } from 'react';
import { Box, Tabs, Tab, TextField, Button, Paper, Typography, Alert, Snackbar, Grid } from '@mui/material';

function App() {
  const [activeTab, setActiveTab] = useState(0);
  const [formatToolTab, setFormatToolTab] = useState(0);
  const [inputText, setInputText] = useState('');
  const [outputText, setOutputText] = useState('');
  const [snackbarOpen, setSnackbarOpen] = useState(false);
  const [snackbarMessage, setSnackbarMessage] = useState('');
  
  // 格式化工具使用次数
  const [toolUsage, setToolUsage] = useState({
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
  });
  
  // 格式化工具配置
  const formatTools = [
    { id: 'js', name: 'JS压缩/格式化', type: 'js' },
    { id: 'js-obfuscate', name: 'JS混淆加密', type: 'js', action: 'obfuscate' },
    { id: 'css', name: 'CSS压缩/格式化', type: 'css' },
    { id: 'xml', name: 'XML排序/压缩/格式化', type: 'xml' },
    { id: 'sql', name: 'SQL压缩/格式化', type: 'sql' },
    { id: 'python', name: 'Python格式化', type: 'python' },
    { id: 'vbscript', name: 'VBScript格式化', type: 'vbscript' },
    { id: 'ruby', name: 'Ruby格式化', type: 'ruby' },
    { id: 'perl', name: 'Perl格式化', type: 'perl' },
    { id: 'csharp', name: 'C#格式化', type: 'csharp' },
    { id: 'java', name: 'Java格式化', type: 'java' },
    { id: 'php', name: 'PHP格式化', type: 'php' },
    { id: 'c', name: 'C语言格式化', type: 'c' }
  ];
  
  // 按使用次数排序工具
  const sortedTools = [...formatTools].sort((a, b) => {
    const usageA = toolUsage[a.id] || 0;
    const usageB = toolUsage[b.id] || 0;
    return usageB - usageA;
  });

  // 处理标签切换
  const handleTabChange = (event, newValue) => {
    setActiveTab(newValue);
    if (newValue === 1) {
      setFormatToolTab(0); // 默认选中第一个工具
    }
    setInputText('');
    setOutputText('');
  };

  // 处理格式化工具子标签切换
  const handleFormatToolTabChange = (event, newValue) => {
    setFormatToolTab(newValue);
    setInputText('');
    setOutputText('');
  };

  // 更新工具使用次数
  const updateToolUsage = (toolId) => {
    setToolUsage(prev => ({
      ...prev,
      [toolId]: (prev[toolId] || 0) + 1
    }));
  };

  // 处理输入变化
  const handleInputChange = (event) => {
    setInputText(event.target.value);
  };

  // 复制到剪贴板
  const copyToClipboard = () => {
    navigator.clipboard.writeText(outputText)
      .then(() => {
        setSnackbarMessage('已复制到剪贴板');
        setSnackbarOpen(true);
      })
      .catch(err => {
        setSnackbarMessage('复制失败');
        setSnackbarOpen(true);
      });
  };

  // 大小写转换功能
  const handleCaseConvert = (type) => {
    if (!inputText) {
      setSnackbarMessage('请输入文本');
      setSnackbarOpen(true);
      return;
    }

    let result = '';
    switch (type) {
      case 'uppercase':
        result = inputText.toUpperCase();
        break;
      case 'lowercase':
        result = inputText.toLowerCase();
        break;
      case 'capitalize':
        result = inputText.split(' ').map(word => 
          word.charAt(0).toUpperCase() + word.slice(1).toLowerCase()
        ).join(' ');
        break;
      default:
        result = inputText;
    }
    setOutputText(result);
  };

  // 格式化功能
  const handleFormat = (type, action = 'format', toolId = null) => {
    if (!inputText) {
      setSnackbarMessage('请输入文本');
      setSnackbarOpen(true);
      return;
    }

    try {
      let result = '';
      switch (type) {
        case 'js':
          if (action === 'format') {
            // 简单的JS格式化
            result = inputText
              .replace(/({|\[)/g, '$1\n  ')
              .replace(/(}|\])/g, '\n$1')
              .replace(/;/g, ';\n')
              .replace(/,/g, ',\n  ');
          } else if (action === 'minify') {
            // JS压缩
            result = inputText
              .replace(/\s+/g, ' ')
              .replace(/\s*{/g, '{')
              .replace(/}\s*/g, '}')
              .replace(/\s*;/g, ';')
              .replace(/\s*,/g, ',');
          } else if (action === 'obfuscate') {
            // 简单的JS混淆
            result = inputText
              .replace(/var\s+([a-zA-Z_$][a-zA-Z0-9_$]*)/g, 'var _$1')
              .replace(/function\s+([a-zA-Z_$][a-zA-Z0-9_$]*)/g, 'function _$1');
          }
          break;
        case 'css':
          if (action === 'format') {
            // CSS格式化
            result = inputText
              .replace(/\{/g, ' {\n  ')
              .replace(/\}/g, '\n}\n')
              .replace(/;/g, ';\n  ');
          } else if (action === 'minify') {
            // CSS压缩
            result = inputText
              .replace(/\s+/g, ' ')
              .replace(/\s*{/g, '{')
              .replace(/}\s*/g, '}')
              .replace(/\s*;/g, ';')
              .replace(/\s*,/g, ',');
          }
          break;
        case 'xml':
          if (action === 'format') {
            // XML格式化
            let formatted = inputText.replace(/></g, '>\n<');
            formatted = formatted.replace(/</g, '  <');
            formatted = formatted.replace(/\n  </g, '\n<');
            formatted = formatted.replace(/<([a-zA-Z][a-zA-Z0-9]*)([^>]*)>/g, '<$1$2>\n');
            result = formatted;
          } else if (action === 'minify') {
            // XML压缩
            result = inputText.replace(/\s+/g, ' ').trim();
          }
          break;
        case 'sql':
          if (action === 'format') {
            // SQL格式化
            result = inputText
              .replace(/SELECT|FROM|WHERE|JOIN|GROUP BY|ORDER BY|INSERT|UPDATE|DELETE|CREATE|ALTER|DROP/i, '\n$&')
              .replace(/,/g, ',\n  ');
          } else if (action === 'minify') {
            // SQL压缩
            result = inputText.replace(/\s+/g, ' ').trim();
          }
          break;
        case 'python':
          // Python格式化（简单实现）
          result = inputText
            .replace(/:/g, ':\n  ')
            .replace(/\n\s*\n/g, '\n\n');
          break;
        case 'ruby':
          // Ruby格式化（简单实现）
          result = inputText
            .replace(/def\s+/g, 'def ')
            .replace(/end/g, 'end\n');
          break;
        case 'perl':
          // Perl格式化（简单实现）
          result = inputText
            .replace(/;/g, ';\n')
            .replace(/\{/g, ' {\n  ')
            .replace(/\}/g, '\n}');
          break;
        case 'csharp':
          // C#格式化（简单实现）
          result = inputText
            .replace(/\{/g, ' {\n  ')
            .replace(/\}/g, '\n}')
            .replace(/;/g, ';\n');
          break;
        case 'java':
          // Java格式化（简单实现）
          result = inputText
            .replace(/\{/g, ' {\n  ')
            .replace(/\}/g, '\n}')
            .replace(/;/g, ';\n');
          break;
        case 'php':
          // PHP格式化（简单实现）
          result = inputText
            .replace(/\{/g, ' {\n  ')
            .replace(/\}/g, '\n}')
            .replace(/;/g, ';\n');
          break;
        case 'c':
          // C语言格式化（简单实现）
          result = inputText
            .replace(/\{/g, ' {\n  ')
            .replace(/\}/g, '\n}')
            .replace(/;/g, ';\n');
          break;
        case 'vbscript':
          // VBScript格式化（简单实现）
          result = inputText
            .replace(/\n/g, '\n')
            .replace(/End\s+[A-Za-z]+/g, '$&\n');
          break;
        default:
          result = inputText;
      }
      setOutputText(result);
      // 更新工具使用次数
      if (toolId) {
        updateToolUsage(toolId);
      }
    } catch (e) {
      setSnackbarMessage('格式化失败，请检查输入');
      setSnackbarOpen(true);
    }
  };

  // 清空输入和输出
  const handleClear = () => {
    setInputText('');
    setOutputText('');
  };

  // 添加Demo数据
  const addDemoData = (toolId) => {
    let demoData = '';
    switch (toolId) {
      case 'js':
        demoData = 'function hello() { console.log("Hello, world!"); } const arr = [1, 2, 3];';
        break;
      case 'js-obfuscate':
        demoData = 'function hello() { var name = "world"; console.log("Hello, " + name + "!"); }';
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
    setInputText(demoData);
    setOutputText('');
  };

  // Base64编码/解码功能
  const handleBase64 = (type) => {
    if (!inputText) {
      setSnackbarMessage('请输入文本');
      setSnackbarOpen(true);
      return;
    }

    let result = '';
    try {
      if (type === 'encode') {
        result = btoa(unescape(encodeURIComponent(inputText)));
      } else {
        result = decodeURIComponent(escape(atob(inputText)));
      }
      setOutputText(result);
    } catch (e) {
      setSnackbarMessage('操作失败，请检查输入');
      setSnackbarOpen(true);
    }
  };

  // 时间戳转换功能
  const handleTimestamp = (type) => {
    if (type === 'current') {
      const now = Date.now();
      setInputText(now.toString());
      setOutputText(new Date(now).toLocaleString());
    } else if (inputText) {
      try {
        const timestamp = parseInt(inputText);
        if (!isNaN(timestamp)) {
          setOutputText(new Date(timestamp).toLocaleString());
        } else {
          setSnackbarMessage('请输入有效的时间戳');
          setSnackbarOpen(true);
        }
      } catch (e) {
        setSnackbarMessage('操作失败，请检查输入');
        setSnackbarOpen(true);
      }
    } else {
      setSnackbarMessage('请输入时间戳');
      setSnackbarOpen(true);
    }
  };

  return (
    <Box sx={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column' }}>
      <Paper elevation={0} sx={{ p: 2, borderBottom: 1, borderColor: 'divider' }}>
        <Typography variant="h6" component="h1">
          DevClaw - 开发者工具集
        </Typography>
      </Paper>
      
      <Tabs
        value={activeTab}
        onChange={handleTabChange}
        variant="fullWidth"
        sx={{ borderBottom: 1, borderColor: 'divider' }}
      >
        <Tab label="大小写转换" />
        <Tab label="格式化合集" />
        <Tab label="Base64编码/解码" />
        <Tab label="时间戳转换" />
      </Tabs>

      <Box sx={{ flex: 1, p: 2, overflow: 'auto', display: 'flex', flexDirection: 'column' }}>
        {/* 大小写转换 */}
        {activeTab === 0 && (
          <Box sx={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
            <TextField
              label="输入文本"
              multiline
              fullWidth
              variant="outlined"
              value={inputText}
              onChange={handleInputChange}
              sx={{ mb: 2, flex: 1 }}
            />
            <Box sx={{ display: 'flex', gap: 2, mb: 2 }}>
              <Button variant="contained" onClick={() => handleCaseConvert('uppercase')}>
                转为大写
              </Button>
              <Button variant="contained" onClick={() => handleCaseConvert('lowercase')}>
                转为小写
              </Button>
              <Button variant="contained" onClick={() => handleCaseConvert('capitalize')}>
                首字母大写
              </Button>
            </Box>
            <TextField
              label="转换结果"
              multiline
              fullWidth
              variant="outlined"
              value={outputText}
              readOnly
              sx={{ flex: 1 }}
            />
          </Box>
        )}

        {/* 格式化工具合集 */}
        {activeTab === 1 && (
          <Box sx={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
            <Tabs
              value={formatToolTab}
              onChange={handleFormatToolTabChange}
              variant="scrollable"
              scrollButtons="auto"
              sx={{ borderBottom: 1, borderColor: 'divider', mb: 2 }}
            >
              {sortedTools.map((tool, index) => (
                <Tab key={tool.id} label={tool.name} />
              ))}
            </Tabs>
            
            <TextField
              label={
                sortedTools[formatToolTab] ? `输入${sortedTools[formatToolTab].name.split('格式化')[0].split('压缩/')[0].split('排序/')[0].trim()}` : "输入文本"
              }
              multiline
              fullWidth
              variant="outlined"
              value={inputText}
              onChange={handleInputChange}
              sx={{ mb: 2, flex: 1 }}
            />
            
            <Box sx={{ display: 'flex', gap: 2, mb: 2, flexWrap: 'wrap' }}>
              {sortedTools[formatToolTab] && (
                <>
                  {sortedTools[formatToolTab].id === 'js' && (
                    <>
                      <Button variant="contained" onClick={() => handleFormat('js', 'format', 'js')}>
                        格式化
                      </Button>
                      <Button variant="contained" onClick={() => handleFormat('js', 'minify', 'js')}>
                        压缩
                      </Button>
                    </>
                  )}
                  {sortedTools[formatToolTab].id === 'js-obfuscate' && (
                    <Button variant="contained" onClick={() => handleFormat('js', 'obfuscate', 'js-obfuscate')}>
                      混淆加密
                    </Button>
                  )}
                  {sortedTools[formatToolTab].id === 'css' && (
                    <>
                      <Button variant="contained" onClick={() => handleFormat('css', 'format', 'css')}>
                        格式化
                      </Button>
                      <Button variant="contained" onClick={() => handleFormat('css', 'minify', 'css')}>
                        压缩
                      </Button>
                    </>
                  )}
                  {sortedTools[formatToolTab].id === 'xml' && (
                    <>
                      <Button variant="contained" onClick={() => handleFormat('xml', 'format', 'xml')}>
                        格式化
                      </Button>
                      <Button variant="contained" onClick={() => handleFormat('xml', 'minify', 'xml')}>
                        压缩
                      </Button>
                    </>
                  )}
                  {sortedTools[formatToolTab].id === 'sql' && (
                    <>
                      <Button variant="contained" onClick={() => handleFormat('sql', 'format', 'sql')}>
                        格式化
                      </Button>
                      <Button variant="contained" onClick={() => handleFormat('sql', 'minify', 'sql')}>
                        压缩
                      </Button>
                    </>
                  )}
                  {['python', 'vbscript', 'ruby', 'perl', 'csharp', 'java', 'php', 'c'].includes(sortedTools[formatToolTab].id) && (
                    <Button variant="contained" onClick={() => handleFormat(sortedTools[formatToolTab].type, 'format', sortedTools[formatToolTab].id)}>
                      格式化
                    </Button>
                  )}
                  
                  {/* 清空和Demo数据按钮 */}
                  <Button variant="outlined" onClick={handleClear}>
                    清空
                  </Button>
                  <Button variant="outlined" onClick={() => addDemoData(sortedTools[formatToolTab].id)}>
                    示例数据
                  </Button>
                </>
              )}
            </Box>
            
            <TextField
              label="格式化结果"
              multiline
              fullWidth
              variant="outlined"
              value={outputText}
              readOnly
              sx={{ flex: 1 }}
            />
          </Box>
        )}

        {/* Base64编码/解码 */}
        {activeTab === 2 && (
          <Box sx={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
            <TextField
              label="输入文本"
              multiline
              fullWidth
              variant="outlined"
              value={inputText}
              onChange={handleInputChange}
              sx={{ mb: 2, flex: 1 }}
            />
            <Box sx={{ display: 'flex', gap: 2, mb: 2 }}>
              <Button variant="contained" onClick={() => handleBase64('encode')}>
                Base64编码
              </Button>
              <Button variant="contained" onClick={() => handleBase64('decode')}>
                Base64解码
              </Button>
            </Box>
            <TextField
              label="转换结果"
              multiline
              fullWidth
              variant="outlined"
              value={outputText}
              readOnly
              sx={{ flex: 1 }}
            />
          </Box>
        )}

        {/* 时间戳转换 */}
        {activeTab === 3 && (
          <Box sx={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
            <TextField
              label="输入时间戳"
              fullWidth
              variant="outlined"
              value={inputText}
              onChange={handleInputChange}
              sx={{ mb: 2 }}
            />
            <Box sx={{ display: 'flex', gap: 2, mb: 2 }}>
              <Button variant="contained" onClick={() => handleTimestamp('current')}>
                获取当前时间戳
              </Button>
              <Button variant="contained" onClick={() => handleTimestamp('convert')}>
                转换为日期时间
              </Button>
            </Box>
            <TextField
              label="转换结果"
              fullWidth
              variant="outlined"
              value={outputText}
              readOnly
              sx={{ flex: 1 }}
            />
          </Box>
        )}
      </Box>

      <Box sx={{ p: 2, borderTop: 1, borderColor: 'divider', display: 'flex', justifyContent: 'flex-end' }}>
        <Button variant="outlined" onClick={copyToClipboard} disabled={!outputText}>
          复制结果
        </Button>
      </Box>

      <Snackbar
        open={snackbarOpen}
        autoHideDuration={3000}
        onClose={() => setSnackbarOpen(false)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      >
        <Alert onClose={() => setSnackbarOpen(false)} severity="info" sx={{ width: '100%' }}>
          {snackbarMessage}
        </Alert>
      </Snackbar>
    </Box>
  );
}

export default App;