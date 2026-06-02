export const APP_VERSION = __APP_VERSION__

export const menuData = [
  {
    id: 'format',
    name: '格式化合集',
    icon: 'clipboard-list',
    children: [
      { id: 'json', name: 'JSON 工具', tools: ['jsonTool'] },
      { id: 'js', name: 'JS压缩/格式化', tools: ['jsTool'] },
      { id: 'js-obfuscate', name: 'JS混淆加密', tools: ['js-obfuscateTool'] },
      { id: 'css', name: 'CSS压缩/格式化', tools: ['cssTool'] },
      { id: 'xml', name: 'XML排序/压缩/格式化', tools: ['xmlTool'] },
      { id: 'sql', name: 'SQL压缩/格式化', tools: ['sqlTool'] },
      { id: 'python', name: 'Python格式化', tools: ['pythonTool'] },
      { id: 'vbscript', name: 'VBScript格式化', tools: ['vbscriptTool'] },
      { id: 'ruby', name: 'Ruby格式化', tools: ['rubyTool'] },
      { id: 'perl', name: 'Perl格式化', tools: ['perlTool'] },
      { id: 'csharp', name: 'C#格式化', tools: ['csharpTool'] },
      { id: 'java', name: 'Java格式化', tools: ['javaTool'] },
      { id: 'php', name: 'PHP格式化', tools: ['phpTool'] },
      { id: 'c', name: 'C语言格式化', tools: ['cTool'] },
      { id: 'html', name: 'HTML格式化', tools: ['htmlTool'] },
      { id: 'case', name: '大小写转换', tools: ['caseTool'] },
      { id: 'base64', name: 'Base64编码/解码', tools: ['base64Tool'] },
      { id: 'timestamp', name: '时间戳转换', tools: ['timestampTool'] }
    ]
  },
  {
    id: 'system',
    name: '系统修改合集',
    icon: 'wrench',
    children: [
      { id: 'hosts', name: 'Hosts文件管理', tools: ['hostsTool'] }
    ]
  }
]

export const availableTools = [
  { id: 'caseTool', name: '大小写转换', icon: 'type', parent: 'format' },
  { id: 'format', name: '格式化合集', icon: 'clipboard-list' },
  { id: 'jsTool', name: 'JavaScript', icon: 'file-code-2', parent: 'format' },
  { id: 'js-obfuscateTool', name: 'JS混淆', icon: 'lock', parent: 'format' },
  { id: 'cssTool', name: 'CSS', icon: 'palette', parent: 'format' },
  { id: 'htmlTool', name: 'HTML', icon: 'file-text', parent: 'format' },
  { id: 'xmlTool', name: 'XML', icon: 'file-code', parent: 'format' },
  { id: 'sqlTool', name: 'SQL', icon: 'database', parent: 'format' },
  { id: 'pythonTool', name: 'Python', icon: 'terminal', parent: 'format' },
  { id: 'rubyTool', name: 'Ruby', icon: 'diamond', parent: 'format' },
  { id: 'perlTool', name: 'Perl', icon: 'terminal', parent: 'format' },
  { id: 'csharpTool', name: 'C#', icon: 'hash', parent: 'format' },
  { id: 'javaTool', name: 'Java', icon: 'coffee', parent: 'format' },
  { id: 'phpTool', name: 'PHP', icon: 'file-code', parent: 'format' },
  { id: 'cTool', name: 'C/C++', icon: 'settings', parent: 'format' },
  { id: 'vbscriptTool', name: 'VBScript', icon: 'file-text', parent: 'format' },
  { id: 'jsonTool', name: 'JSON工具', icon: 'braces', parent: 'format' },
  { id: 'base64Tool', name: 'Base64编码/解码', icon: 'key-round', parent: 'format' },
  { id: 'timestampTool', name: '时间戳转换', icon: 'clock', parent: 'format' },
  { id: 'system', name: '系统修改合集', icon: 'wrench' },
  { id: 'hostsTool', name: 'Hosts文件管理', icon: 'globe', parent: 'system' }
]

export const DEDICATED_PANELS = ['case', 'base64', 'timestamp', 'hosts', 'json']

export const CHANGELOG = [
  {
    date: '2026-05-24',
    versions: [
      {
        version: '1.1.2',
        changes: [
          { category: '改进', type: 'improve', items: [
            '清理旧架构冗余文件：index.html、index.js、lib/lucide.min.js'
          ]}
        ]
      },
      {
        version: '1.1.1',
        changes: [
          { category: '修复', type: 'fix', items: [
            '修复 package.json 版本号与 plugin.json/constants.js 不一致的问题',
            '修复 plugin.json 缺少 JSON 工具搜索入口的问题（新增 json/JSON 指令）',
            '修复 useUtools dbGet 对 utools.db 数据双重解析的问题',
            '修复 FrequentList 高频页面图标无法渲染的问题',
            '修复 FavoritesList 收藏页面图标无法渲染的问题',
            '修复 TreeItem 目录排序绕过响应式系统直接读取 localStorage 的问题',
            '修复 useNotification 通知定时器未清理导致新通知被旧定时器误关的问题'
          ]},
          { category: '改进', type: 'improve', items: [
            'useHosts 依赖注入移至模块顶层，语义更清晰',
            'FavoritesList 收藏夹菜单功能实现：支持重命名、上移、下移、删除文件夹',
            'FavoritesList 右键菜单和三点菜单使用 Lucide 图标',
            '清理旧架构冗余文件：lib/lucide.min.js、根目录 index.html/index.js'
          ]}
        ]
      },
      {
        version: '1.1.0',
        changes: [
          { category: '新增', type: 'new', items: [
            '采用 Vue 3 + Vite 工程化架构，替代原有纯 HTML/JS/CSS 架构',
            '引入 Vue 3 Composition API + script setup 组件化开发模式',
            '引入 lucide-vue-next 图标库替代 CDN 方式加载 Lucide Icons',
            '创建 composables 组合式函数体系（useUtools、useFavorites、useToolUsage、useSettings、useNotification、useHosts）',
            '创建 utils 工具函数模块（constants、formatters、jsonTools）',
            '创建 15 个 Vue 组件（TreeItem、FavoritesList、FrequentList、CasePanel、FormatPanel、JsonPanel、Base64Panel、TimestampPanel、HostsPanel、NotificationArea、SettingsModal、PromptDialog、ConfirmDialog、FolderSelectModal）',
            'Vite 构建配置，自动复制 plugin.json、preload.js、logo.png 到 dist/ 目录',
            '支持 npm run dev 开发热更新和 npm run build 生产构建'
          ]},
          { category: '改进', type: 'improve', items: [
            '项目源码迁移至 src/ 目录，构建输出至 dist/ 目录',
            '通过 provide/inject 实现跨组件状态共享'
          ]}
        ]
      }
    ]
  },
  {
    date: '2026-05-23',
    versions: [
      {
        version: '1.0.2',
        changes: [
          { category: '改进', type: 'improve', items: [
            '采用语义化版本控制规范（Semantic Versioning 2.0.0）',
            '版本号格式从 YY.M.N 改为 MAJOR.MINOR.PATCH',
            '参考文档：https://semver.org/lang/zh-CN/'
          ]}
        ]
      },
      {
        version: '1.0.1',
        changes: [
          { category: '修复', type: 'fix', items: [
            '统一版本号：plugin.json、APP_VERSION、CHANGELOG 三处版本号保持一致',
            'plugin.json 增加 pluginSetting 配置（single: true, height: 544）',
            'plugin.json 增加 hosts-manager 功能入口（指令：hosts、hosts文件）',
            'plugin.json 更新 description 增加 Hosts文件管理描述',
            '将 about 页面的 emoji 图标替换为 Lucide 图标，符合图标规范'
          ]}
        ]
      }
    ]
  },
  {
    date: '2026-05-20',
    versions: [
      {
        version: '1.0.0',
        changes: [
          { category: '新增', type: 'new', items: [
            '初始版本发布',
            '大小写转换工具',
            '格式化合集（JS/CSS/XML/SQL/Python/Ruby/Perl/C#/Java/PHP/C/VBScript/HTML）',
            'JSON 工具合集（格式化/校验/转义/转换）',
            'Base64 编码/解码',
            '时间戳转换',
            '收藏夹功能（支持文件夹分组）',
            '高频使用统计',
            '目录结构自定义配置'
          ]}
        ]
      }
    ]
  }
]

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
