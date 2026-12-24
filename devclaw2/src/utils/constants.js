export const APP_VERSION = __APP_VERSION__
export { CHANGELOG } from './changelogData'

export const menuData = [
  {
    id: 'format',
    name: '格式化合集',
    icon: 'clipboard-list',
    children: [
      { id: 'json', name: 'JSON 工具', icon: 'braces', tools: ['jsonTool'] },
      { id: 'js', name: 'JS压缩/格式化', icon: 'file-code-2', tools: ['jsTool'] },
      { id: 'js-obfuscate', name: 'JS混淆加密', icon: 'lock', tools: ['js-obfuscateTool'] },
      { id: 'css', name: 'CSS压缩/格式化', icon: 'palette', tools: ['cssTool'] },
      { id: 'xml', name: 'XML排序/压缩/格式化', icon: 'file-code', tools: ['xmlTool'] },
      { id: 'sql', name: 'SQL压缩/格式化', icon: 'database', tools: ['sqlTool'] },
      { id: 'python', name: 'Python格式化', icon: 'terminal', tools: ['pythonTool'] },
      { id: 'vbscript', name: 'VBScript格式化', icon: 'scroll-text', tools: ['vbscriptTool'] },
      { id: 'ruby', name: 'Ruby格式化', icon: 'gem', tools: ['rubyTool'] },
      { id: 'perl', name: 'Perl格式化', icon: 'file-terminal', tools: ['perlTool'] },
      { id: 'csharp', name: 'C#格式化', icon: 'hash', tools: ['csharpTool'] },
      { id: 'java', name: 'Java格式化', icon: 'coffee', tools: ['javaTool'] },
      { id: 'php', name: 'PHP格式化', icon: 'file-braces', tools: ['phpTool'] },
      { id: 'c', name: 'C语言格式化', icon: 'cpu', tools: ['cTool'] },
      { id: 'html', name: 'HTML格式化', icon: 'code-xml', tools: ['htmlTool'] },
      { id: 'case', name: '大小写转换', icon: 'case-sensitive', tools: ['caseTool'] },
      { id: 'base64', name: 'Base64编码/解码', icon: 'key-round', tools: ['base64Tool'] },
      { id: 'timestamp', name: '时间戳转换', icon: 'clock', tools: ['timestampTool'] }
    ]
  },
  {
    id: 'system',
    name: '系统修改合集',
    icon: 'wrench',
    children: [
      { id: 'hosts', name: 'Hosts文件管理', icon: 'globe', tools: ['hostsTool'] },
      { id: 'routes', name: '路由设置', icon: 'route', tools: ['routeTool'] },
      { id: 'screenshot', name: '截图工具', icon: 'scissors', tools: ['screenshotTool'] }
    ]
  }
]

export const availableTools = [
  { id: 'caseTool', name: '大小写转换', icon: 'case-sensitive', parent: 'format' },
  { id: 'format', name: '格式化合集', icon: 'clipboard-list' },
  { id: 'jsTool', name: 'JavaScript', icon: 'file-code-2', parent: 'format' },
  { id: 'js-obfuscateTool', name: 'JS混淆', icon: 'lock', parent: 'format' },
  { id: 'cssTool', name: 'CSS', icon: 'palette', parent: 'format' },
  { id: 'htmlTool', name: 'HTML', icon: 'code-xml', parent: 'format' },
  { id: 'xmlTool', name: 'XML', icon: 'file-code', parent: 'format' },
  { id: 'sqlTool', name: 'SQL', icon: 'database', parent: 'format' },
  { id: 'pythonTool', name: 'Python', icon: 'terminal', parent: 'format' },
  { id: 'rubyTool', name: 'Ruby', icon: 'gem', parent: 'format' },
  { id: 'perlTool', name: 'Perl', icon: 'file-terminal', parent: 'format' },
  { id: 'csharpTool', name: 'C#', icon: 'hash', parent: 'format' },
  { id: 'javaTool', name: 'Java', icon: 'coffee', parent: 'format' },
  { id: 'phpTool', name: 'PHP', icon: 'file-braces', parent: 'format' },
  { id: 'cTool', name: 'C/C++', icon: 'cpu', parent: 'format' },
  { id: 'vbscriptTool', name: 'VBScript', icon: 'scroll-text', parent: 'format' },
  { id: 'jsonTool', name: 'JSON工具', icon: 'braces', parent: 'format' },
  { id: 'base64Tool', name: 'Base64编码/解码', icon: 'key-round', parent: 'format' },
  { id: 'timestampTool', name: '时间戳转换', icon: 'clock', parent: 'format' },
  { id: 'system', name: '系统修改合集', icon: 'wrench' },
  { id: 'hostsTool', name: 'Hosts文件管理', icon: 'globe', parent: 'system' },
  { id: 'routeTool', name: '路由设置', icon: 'route', parent: 'system' },
  { id: 'screenshotTool', name: '截图工具', icon: 'scissors', parent: 'system' }
]

export const DEDICATED_PANELS = ['case', 'base64', 'timestamp', 'hosts', 'route', 'json', 'screenshot']

export function getAllLeafItems() {
  const leaves = []
  const collect = (items, parentIcon) => {
    items.forEach(item => {
      if (item.children && item.children.length > 0) {
        collect(item.children, item.icon)
      } else {
        leaves.push({
          id: item.id,
          name: item.name,
          icon: item.icon || parentIcon || 'file-text',
          tools: item.tools || []
        })
      }
    })
  }
  collect(menuData, 'folder')
  return leaves
}

export function getLeafItemInfo(itemId) {
  return getAllLeafItems().find(l => l.id === itemId)
}

export function findItemById(items, id) {
  for (const item of items) {
    if (item.id === id) return item
    if (item.children && item.children.length > 0) {
      const found = findItemById(item.children, id)
      if (found) return found
    }
  }
  return null
}

export function findMenuItemByToolId(activeTool, activeSubTool) {
  if (activeSubTool) {
    const leaf = getAllLeafItems().find(l => l.tools.includes(activeSubTool))
    if (leaf) return findItemById(menuData, leaf.id)
  }
  const item = findItemById(menuData, activeTool)
  if (item) return item
  const leaf = getAllLeafItems().find(l => l.tools.some(t => t.replace(/Tool$/, '') === activeTool))
  if (leaf) return findItemById(menuData, leaf.id)
  return null
}
