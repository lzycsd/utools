// 此文件由 sync-changelog.js 依据 CHANGELOG.txt 自动生成，请勿手动修改
// 修改更新日志请编辑 CHANGELOG.txt，然后执行 npm run build（prebuild 会自动同步）

export const CHANGELOG = [
  {
    "date": "2026-12-24",
    "versions": [
      {
        "version": "1.18.0",
        "changes": [
          {
            "category": "新增",
            "type": "new",
            "items": [
              "补齐匹配指令，现共 22 条匹配规则：",
              "时间戳转换新增「日期转时间戳」正则匹配，输入 `YYYY-MM-DD`、`YYYY/MM/DD` 或带时间的日期字符串可直接进入并回填",
              "格式化类功能新增按语言识别的正则匹配（JS、JS 混淆、CSS、XML、SQL、Python、HTML、Java、C#、PHP、C、Ruby、Perl、VBScript），命中后进入对应格式化面板并自动回填代码",
              "路由设置新增路由命令正则匹配，输入 `route add` / `route delete` 命令（支持多行）自动进入路由设置并预填到批量导入框；无项目时预填到新建项目弹窗",
              "贴图新增图片（`img`）与文字（`over`）匹配：粘贴/拖入图片可直接贴图，选中文字可直接文字贴图"
            ]
          },
          {
            "category": "改进",
            "type": "improve",
            "items": [
              "FormatPanel 支持 pendingText 回填匹配到的代码",
              "RoutePanel 支持 pendingText 预填路由命令到批量导入框",
              "贴图桥接层新增按文字、图片 Data URL 创建贴图窗口的能力",
              "匹配到的贴图内容不再同时写入 pendingText，避免污染其他面板的文本回填"
            ]
          }
        ]
      },
      {
        "version": "1.17.0",
        "changes": [
          {
            "category": "新增",
            "type": "new",
            "items": [
              "截图工具设置新增「取色后隐藏本窗口」（默认开启）：点击屏幕取色时自动隐藏当前 DevClaw 窗口（含分离窗口），取色结束后自动恢复显示，避免本窗口遮挡取色区域"
            ]
          }
        ]
      },
      {
        "version": "1.16.0",
        "changes": [
          {
            "category": "新增",
            "type": "new",
            "items": [
              "截图标注新增「马赛克画笔」工具（快捷键 B）：支持按住鼠标自由涂抹，对任意形状区域进行像素化马赛克处理；画笔粗细由工具栏「粗细」滑块控制，支持撤销/重做，以及切换到选择工具后选中并拖动马赛克笔迹；原有矩形马赛克保留并标注为「矩形马赛克」"
            ]
          }
        ]
      },
      {
        "version": "1.15.2",
        "changes": [
          {
            "category": "改进",
            "type": "improve",
            "items": [
              "优化截图响应速度，消除点击截图后的明显延迟：截图辅助程序改为常驻服务模式并预热，将隐藏窗口、等待画面稳定与屏幕捕获合并为一次调用，去掉每次启动进程的等待；同时预热并复用隐藏的截图遮罩窗口，点击截图时无需重新创建窗口与加载页面，遮罩与画面显示明显更快"
            ]
          }
        ]
      },
      {
        "version": "1.15.1",
        "changes": [
          {
            "category": "修复",
            "type": "fix",
            "items": [
              "修复点击截图后出现「加载屏幕画面失败」的问题：截图预览图片改为收到画面数据后再创建，避免空图片地址触发错误提示；截图遮罩、置顶贴图与贴图右键菜单改为加载完成后主动请求初始化数据并握手显示，不再依赖 uTools 自定义窗口创建回调，在隐藏主窗口后也能稳定加载截图画面"
            ]
          }
        ]
      },
      {
        "version": "1.15.0",
        "changes": [
          {
            "category": "新增",
            "type": "new",
            "items": [
              "截图工具设置新增「截图后隐藏本窗口」（默认开启）：点击截图时自动隐藏当前 DevClaw 窗口（分离后的独立窗口通过 Windows 原生接口隐藏），避免把本窗口截入画面，截图结束后自动恢复显示",
              "截图工具设置新增「截图后置顶截图」（默认开启）：截图完成后自动将本截图置顶显示并可随意拖动；复制或保存完成后同样自动置顶"
            ]
          },
          {
            "category": "修复",
            "type": "fix",
            "items": [
              "修复「截图存放目录」设置与实际保存位置不一致的问题：截图自动保存到所设置的目录（未设置时默认 `图片\\DevClaw`），历史索引与缩略图迁移到本地缓存目录 `~/.devclaw/cache`，旧版 `~/.devclaw/screenshots` 中的历史图片会在启动时自动迁移到当前截图目录；「打开目录」按钮改为打开当前截图存放目录",
              "修复删除或清空截图历史时可能误删截图目录中其他文件的问题，现在仅删除登记在历史记录中的截图文件"
            ]
          },
          {
            "category": "改进",
            "type": "improve",
            "items": [
              "保存对话框默认文件名与自动保存统一命名；当另存位置与截图存放目录相同时，历史记录直接复用该文件，避免产生重复副本"
            ]
          }
        ]
      },
      {
        "version": "1.14.1",
        "changes": [
          {
            "category": "修复",
            "type": "fix",
            "items": [
              "修复 uTools 7.8.0 下缺少 `utools.captureDisplay` 导致提示「当前 uTools 版本不支持屏幕截图 API」而无法截图的问题：新增 Windows 原生屏幕捕获辅助程序（首次自动编译并缓存可执行文件，编译不可用时降级 PowerShell 脚本），兼容多显示器与 DPI 缩放；新版本 uTools 仍优先使用原生 `captureDisplay`",
              "兼容 uTools 7.8.0 自定义窗口仅支持单个创建回调的限制，改为串行创建并初始化窗口，确保多显示器截图遮罩与连续多张贴图均可正常显示",
              "修复屏幕取色在 uTools 7.8.0 下 `screenColorPick` 仅支持回调方式导致的兼容问题",
              "修复截图遮罩或贴图窗口被 Ctrl+W / Alt+F4 关闭后残留截图会话、贴图记录及临时文件的问题"
            ]
          },
          {
            "category": "改进",
            "type": "improve",
            "items": [
              "调整截图工具主面板顶部操作区布局，主按钮与其余操作按钮自动换行，避免窄窗口下按钮被裁切"
            ]
          }
        ]
      },
      {
        "version": "1.14.0",
        "changes": [
          {
            "category": "新增",
            "type": "new",
            "items": [
              "新增「截图工具」（位于「系统修改合集 → 路由设置」下方）：支持区域框选截图、全屏截图、延时 3s/5s 截图与截图历史记录",
              "截图选区支持冻结画面、暗色遮罩、8 向手柄调整、方向键微调、实时尺寸显示，以及放大镜像素放大与 HEX / RGB 取色",
              "截图标注支持矩形、椭圆、箭头、直线、画笔、文字、序号、马赛克、高亮、聚光灯，支持颜色/线宽/字号、撤销/重做、标注选中移动、删除与图层上移/下移",
              "截图结果支持复制（Enter/双击/Ctrl+C）、保存（Ctrl+S，支持 PNG/JPEG/WebP 与质量设置）、置顶贴图（Ctrl+T / 鼠标中键），并自动写入本地截图历史，支持复制、另存、重新置顶与删除",
              "新增置顶贴图窗口：支持图片与文字贴图、拖动到任意位置、滚轮缩放、方向键微调、右键菜单（复制/另存/恢复默认大小/关闭）、Esc 关闭、贴图全部隐藏/显示/关闭",
              "新增 uTools 指令「截图」「截图工具」「screenshot」与「贴图」，可在面板一键跳转设置 uTools 全局快捷键",
              "新增主面板截图控制台与设置项：默认保存目录、图片格式与质量、历史保留数量、复制/保存通知、面板截图后返回主界面"
            ]
          },
          {
            "category": "改进",
            "type": "improve",
            "items": [
              "plugin.json 新增截图与贴图功能指令，菜单新增「截图工具」入口与 Lucide scissors 图标，并补齐目录、收藏、高频列表图标显示",
              "构建配置支持多页面入口（主界面 / 截图窗口 / 贴图窗口）并自动复制截图与贴图 preload 桥接脚本"
            ]
          }
        ]
      }
    ]
  },
  {
    "date": "2026-12-23",
    "versions": [
      {
        "version": "1.13.1",
        "changes": [
          {
            "category": "改进",
            "type": "improve",
            "items": [
              "将插件图标 logo.png 调整为 256×256 像素（高质量缩放，保持透明圆角与清晰度），符合 uTools 图标尺寸建议"
            ]
          }
        ]
      },
      {
        "version": "1.13.0",
        "changes": [
          {
            "category": "新增",
            "type": "new",
            "items": [
              "AI Agent 工具（MCP）补齐纯文本能力，plugin.json 与 registerTool 同步新增 2 个工具：",
              "`format_code`：按语言（js、css、xml、sql、html、python、ruby、perl、csharp、java、c、php、vbscript）格式化或压缩代码",
              "`json_convert`：JSON 与 CSV、XML、YAML、Excel(TSV) 互转，以及 JSON 字符串转义/反转义",
              "`convert_case` 扩展支持财务大写互转：新增 `financial`（阿拉伯数字金额转财务大写）与 `arabic`（财务大写金额转阿拉伯数字）模式"
            ]
          }
        ]
      },
      {
        "version": "1.12.7",
        "changes": [
          {
            "category": "改进",
            "type": "improve",
            "items": [
              "路由设置：将示例命令与校验提示中的 IP 替换为通用示例（10.0.0.0 / 10.1.0.0 / 192.168.1.1），避免发布包中包含特定内网网段与网关信息"
            ]
          }
        ]
      },
      {
        "version": "1.12.6",
        "changes": [
          {
            "category": "改进",
            "type": "improve",
            "items": [
              "由于 DevTool 名称已被其他产品占用，插件品牌名称统一改回 DevClaw：插件名称、侧边栏标题、页面标题、关于页、设置导出文件名及文档恢复为 DevClaw"
            ]
          }
        ]
      },
      {
        "version": "1.12.5",
        "changes": [
          {
            "category": "改进",
            "type": "improve",
            "items": [
              "品牌名称统一为 DevTool：插件名称、侧边栏标题、页面标题、关于页、设置导出文件名及文档中的 DevClaw 全部更新为 DevTool，并补充「开发者工具集 · 电脑工具合集」定位描述"
            ]
          }
        ]
      },
      {
        "version": "1.12.4",
        "changes": [
          {
            "category": "改进",
            "type": "improve",
            "items": [
              "大小写转换面板始终显示「↔ 转为财务大写」按钮（输入财务大写时自动切换为「↔ 财务大写转数字」并高亮），无需先输入数字即可发现该功能；输入框占位提示同步说明支持阿拉伯数字与财务大写金额互转，未输入内容时点击按钮会提示所需输入格式"
            ]
          }
        ]
      },
      {
        "version": "1.12.3",
        "changes": [
          {
            "category": "改进",
            "type": "improve",
            "items": [
              "替换插件图标：新版 512×512 透明 PNG，紫蓝渐变圆角底搭配白色 `</>` 与开口扳手融合图形，去除原图标中的小字，提升小尺寸下的辨识度"
            ]
          }
        ]
      },
      {
        "version": "1.12.2",
        "changes": [
          {
            "category": "改进",
            "type": "improve",
            "items": [
              "为「格式化合集」「系统修改合集」下的全部功能补充独立 Lucide 图标（如 JSON 花括号、Ruby 宝石、Java 咖啡、C 语言芯片、大小写 Aa、VBScript 卷轴、时间戳时钟、Hosts 地球等），目录、收藏与高频列表统一展示"
            ]
          }
        ]
      },
      {
        "version": "1.12.1",
        "changes": [
          {
            "category": "改进",
            "type": "improve",
            "items": [
              "调整 plugin.json 功能顺序，将「JSON 工具」置为首个功能，打开 DevClaw 默认进入 JSON 工具界面"
            ]
          }
        ]
      },
      {
        "version": "1.12.0",
        "changes": [
          {
            "category": "新增",
            "type": "new",
            "items": [
              "支持 uTools 匹配指令：搜索框选中文本可直接进入对应工具，匹配到的文本自动填入输入框",
              "大小写转换、Base64 编码/解码支持任意文本（over）匹配",
              "JSON 工具、时间戳转换支持正则（regex）匹配",
              "接入 AI Agent 工具（MCP）：plugin.json 声明 tools 并通过 utools.registerTool 注册 convert_case、format_json、base64_codec、convert_timestamp 四个工具"
            ]
          },
          {
            "category": "改进",
            "type": "improve",
            "items": [
              "preload 桥接层收紧暴露面：移除通用 readFile/writeFile/getPlatform，改为按用途提供 hosts 文件读写与权限检查、设置文件导入导出（内置对话框）、路由表与路由命令接口；平台判断改用官方 API utools.isWindows()",
              "剪贴板写入统一使用 uTools copyText API（保留浏览器环境降级）",
              "JSON 编辑器悬停延迟存储统一走 useUtools 封装，存储 key 统一为 devClawJsonEditorHoverDelay 并兼容迁移旧 key",
              "onPluginEnter 注册提前至 main.js（应用挂载前）",
              "plugin.json 每个功能精简为一个功能指令，移除冗余 pluginSetting 默认配置"
            ]
          },
          {
            "category": "修复",
            "type": "fix",
            "items": [
              "修复初始设置缺少 jsonTheme 默认值导致设置页主题下拉无默认值及导出配置缺少该字段的问题"
            ]
          }
        ]
      },
      {
        "version": "1.11.4",
        "changes": [
          {
            "category": "改进",
            "type": "improve",
            "items": [
              "路由设置：执行或撤销路由后自动弹出路由表并对比操作前后内容，新增的行以绿色高亮、移除的行以红色高亮，同时显示新增/移除行数统计，便于确认命令是否实际生效"
            ]
          }
        ]
      },
      {
        "version": "1.11.3",
        "changes": [
          {
            "category": "新增",
            "type": "new",
            "items": [
              "路由设置：新增「查看路由表」按钮，可在界面中查看当前系统 `route print` 完整内容，支持刷新与复制；执行或撤销路由后自动弹出路由表窗口，便于确认实际生效情况"
            ]
          }
        ]
      },
      {
        "version": "1.11.2",
        "changes": [
          {
            "category": "改进",
            "type": "improve",
            "items": [
              "路由设置：无管理员权限时自动通过 UAC 提权执行路由命令（批量执行/撤销仅需一次 UAC 确认），无需以管理员身份重启 uTools",
              "路由设置：项目与路由数据存入 uTools 同步数据库，并监听云端同步事件、在云端拉取完成后自动刷新，未开启数据同步时给出提示，同一 uTools 账号登录不同电脑均可使用"
            ]
          },
          {
            "category": "修复",
            "type": "fix",
            "items": [
              "修复路由设置执行时提示「需要管理员权限，请以管理员身份运行 uTools 后重试」而无法执行路由添加/撤销的问题"
            ]
          }
        ]
      },
      {
        "version": "1.11.1",
        "changes": [
          {
            "category": "修复",
            "type": "fix",
            "items": [
              "plugin.json 功能配置：全部功能描述字段由 `explain` 调整为最新官方文档规范的 `description`"
            ]
          }
        ]
      },
      {
        "version": "1.11.0",
        "changes": [
          {
            "category": "新增",
            "type": "new",
            "items": [
              "系统修改合集：新增「路由设置」功能，按项目分组管理并一键执行临时路由命令",
              "项目管理：新建项目（支持粘贴初始路由命令批量初始化）、重命名、删除、切换",
              "路由命令管理：新增、编辑、删除，支持批量粘贴 `route add ...` 命令自动解析、校验与去重",
              "一键执行与撤销：单条/全部执行 `route add`（不带 -p，重启后失效），支持单条/全部 `route delete` 清理已生效路由",
              "执行结果实时反馈与状态标识，无管理员权限、路由已存在等错误给出明确提示",
              "项目与路由配置通过 utools.dbStorage 本地持久化保存"
            ]
          }
        ]
      },
      {
        "version": "1.10.2",
        "changes": [
          {
            "category": "改进",
            "type": "improve",
            "items": [
              "hosts 文件管理：将「追加」和「追加并保存」由追加到文件末尾改为追加到文件最上方，其余逻辑不变",
              "构建流程自动化：打包时通过 sync-changelog.js 自动从 CHANGELOG.txt 同步生成应用内更新日志数据，设置页「更新日志」内容自动保持最新"
            ]
          }
        ]
      }
    ]
  },
  {
    "date": "2026-08-03",
    "versions": [
      {
        "version": "1.10.2",
        "changes": [
          {
            "category": "修复",
            "type": "fix",
            "items": [
              "修复 JSON 对比模式下行级高亮的两个关键 bug：\n1. 父级节点（如包含子差异的数组/对象）的 key 所在行被错误高亮\n例如 `hobbies` 数组中 `codi1ng` 变化，导致 `\"hobbies\": [` 这行被错误标红\n2. 数组项的行号匹配不精确，会找到其他数组的同位置项\n例如 `scores[1]=88` 被错误标记为差异，而真正的差异在 `hobbies[1]`",
              "修复差异统计 `countDiffs` 把含子差异的父容器节点（modified）也计入\n统计导致数量虚高（例如 3 处实际差异被统计为 5 处）"
            ]
          }
        ]
      },
      {
        "version": "1.10.1",
        "changes": [
          {
            "category": "修复",
            "type": "fix",
            "items": [
              "修复 JSON 对比模式下，当两侧行数不一致时（added/removed 类型差异），\n当前差异导航的黄色高亮框会错误地出现在对面面板的非差异行上的问题"
            ]
          }
        ]
      },
      {
        "version": "1.10.0",
        "changes": [
          {
            "category": "新增",
            "type": "new",
            "items": [
              "JSON 工具新增 JSON 对比功能，支持左右/上下分屏对比两个 JSON",
              "对比模式支持显示差异统计（新增/删除/修改/类型变化数量）",
              "对比模式支持差异导航（上一个/下一个差异快速跳转）",
              "对比模式支持「显示相同」/「仅差异」过滤切换",
              "对比模式支持左右两侧一键复制",
              "对比模式自动同步左右两侧滚动位置",
              "对比模式支持三主题适配（Light/Darcula/Dark）"
            ]
          }
        ]
      }
    ]
  },
  {
    "date": "2026-06-07",
    "versions": [
      {
        "version": "1.9.1",
        "changes": [
          {
            "category": "改进",
            "type": "improve",
            "items": [
              "JSON 编辑器行号栏样式重构，改为左对齐布局，修复折叠图标与行号对齐问题",
              "JSON 树形视图行号改为左对齐，与编辑器风格统一",
              "YAML 序列化增强：字符串引号判断逻辑重构为 yamlStrNeedsQuoting 函数，支持更多特殊字符检测",
              "YAML 序列化修复：键名中反斜杠转义处理，避免输出非法 YAML"
            ]
          }
        ]
      }
    ]
  },
  {
    "date": "2026-06-03",
    "versions": [
      {
        "version": "1.9.0",
        "changes": [
          {
            "category": "新增",
            "type": "new",
            "items": [
              "JSON 工具新增代码编辑器，支持语法高亮、行号、代码折叠、括号匹配高亮",
              "JSON 编辑器支持三种主题切换（Light/Dark/Darcula），通过设置-功能页配置默认主题",
              "JSON 工具新增 Excel 互转功能（fromExcel/toExcel），支持从 Excel 复制 Tab 分隔数据互转",
              "设置弹窗新增\"功能\"分类页，支持配置 JSON 工具默认主题"
            ]
          },
          {
            "category": "改进",
            "type": "improve",
            "items": [
              "JSON 转 CSV 增强支持嵌套对象/数组/原始值类型，自动展平和类型推断",
              "CSV 解析器重写，支持引号内换行、多行记录、key-value 和 index-value 格式自动识别",
              "JSON 转 XML 增强：数组项支持使用 name 字段作为标签名，空值自动跳过",
              "YAML 序列化增强：键名智能引号判断、多行字符串转义、数组嵌套对象正确缩进",
              "YAML 解析器重写：支持数组块、嵌套对象、引号字符串、内联空对象/数组、注释跳过"
            ]
          }
        ]
      },
      {
        "version": "1.8.0",
        "changes": [
          {
            "category": "新增",
            "type": "new",
            "items": [
              "设置弹窗新增\"目录默认折叠方式\"配置，支持全部折叠/全部展开，默认全部折叠",
              "设置弹窗新增\"收藏夹默认折叠方式\"配置，支持全部折叠/全部展开，默认全部展开",
              "设置弹窗关闭时检测未保存变更，提示用户选择\"保存并退出\"或\"不保存\""
            ]
          },
          {
            "category": "修复",
            "type": "fix",
            "items": [
              "修复 useSettings 多实例问题，将 settings 改为模块级单例，确保所有组件共享同一份设置数据"
            ]
          }
        ]
      }
    ]
  },
  {
    "date": "2026-05-26",
    "versions": [
      {
        "version": "1.7.0",
        "changes": [
          {
            "category": "新增",
            "type": "new",
            "items": [
              "JSON工具新增树形视图功能，格式化后自动切换到树形视图，支持文本/树形视图切换",
              "新增 JsonTreeView 组件，支持 JSON 数据的树形结构化展示",
              "大小写转换面板新增\"财务大写\"智能转换功能，支持阿拉伯数字与财务大写金额相互转换",
              "自动检测输入类型（数字或财务大写），显示对应的转换按钮"
            ]
          },
          {
            "category": "改进",
            "type": "improve",
            "items": [
              "目录树激活状态改为基于 menuItemId 统一计算（findMenuItemByToolId），替代原来 activeTool/activeSubTool 双参数判断",
              "收藏夹展开状态改为响应式 watch 同步，新增/删除文件夹时自动更新展开状态",
              "收藏弹窗打开时自动填入默认别名（aliasName = defaultName）",
              "收藏操作（选择文件夹/创建并收藏）移除不必要的 nextTick 延迟",
              "useUtools dbGet 增加 JSON 字符串双重解析兼容处理",
              "useUtools dbPut 统一使用 JSON.stringify 序列化数据",
              "useFavorites saveFavorites 使用 JSON.parse(JSON.stringify()) 深拷贝，避免响应式代理写入存储"
            ]
          }
        ]
      },
      {
        "version": "1.6.5",
        "changes": [
          {
            "category": "新增",
            "type": "new",
            "items": [
              "大小写转换面板新增\"财务大写\"智能转换功能，支持阿拉伯数字与财务大写金额相互转换",
              "自动检测输入类型（数字或财务大写），显示对应的转换按钮"
            ]
          }
        ]
      },
      {
        "version": "1.6.2",
        "changes": [
          {
            "category": "改进",
            "type": "improve",
            "items": [
              "preload.js 重构 hosts 路径检测为独立函数 _resolveHostsPath，Windows 环境增加 SystemRoot 环境变量回退",
              "preload.js 新增 getPlatform API，返回平台信息（platform/release/hostname）",
              "useHosts.js 重构 hosts 路径检测为 _detectHostsPath 函数，增加多级降级策略（getHostsPath → getPlatform → navigator.platform）",
              "vite.config.js 构建时自动生成 dist/package.json（type: commonjs），确保 uTools 环境正确识别模块类型"
            ]
          }
        ]
      },
      {
        "version": "1.6.4",
        "changes": [
          {
            "category": "改进",
            "type": "improve",
            "items": [
              "追加 hosts 内容时默认预填示例模板，使用正确的 `#` 注释符替代 `--`"
            ]
          }
        ]
      },
      {
        "version": "1.6.3",
        "changes": [
          {
            "category": "修复",
            "type": "fix",
            "items": [
              "修复 Hosts 文件管理权限状态栏始终显示红色的问题（computed 中 reactive 对象误用 .value 导致 permClass 始终返回 no-permission）",
              "修复 Hosts 文件管理进入面板后不会自动加载 hosts 文件的问题（新增 onMounted 自动调用 loadHostsFile）",
              "修复 Hosts 文件管理无法检测 hosts 文件路径的问题：增强 _detectHostsPath 多级回退策略\n第一级：通过 preload.js 的 getHostsPath() 使用 Node.js os.platform() 可靠检测\n第二级：通过 preload.js 新增的 getPlatform() 辅助确定平台\n第三级：navigator.platform 兜底检测（toLowerCase 增强兼容性）"
            ]
          }
        ]
      },
      {
        "version": "1.6.0",
        "changes": [
          {
            "category": "新增",
            "type": "new",
            "items": [
              "设置页面新增导出配置功能，支持复制到剪贴板和下载为 JSON 文件",
              "设置页面新增导入配置功能，支持粘贴 JSON 内容和从文件加载",
              "导出配置使用 uTools 原生保存文件对话框（showSaveDialog）",
              "导入配置从文件加载使用 uTools 原生文件选择对话框（showOpenDialog）+ preload readFile",
              "导出/导入操作完成后显示应用内通知提示",
              "恢复缺省设置增加确认对话框，防止用户误点击"
            ]
          },
          {
            "category": "修复",
            "type": "fix",
            "items": [
              "修复恢复缺省设置后页面设置值未刷新的问题（重置后同步更新 initialValues）",
              "修复导出/导入对话框按钮点击事件冒泡导致设置窗口意外关闭的问题",
              "修复导出下载文件后无成功提示的问题（改用应用内 showNotification 替代系统通知）"
            ]
          }
        ]
      },
      {
        "version": "1.5.0",
        "changes": [
          {
            "category": "新增",
            "type": "new",
            "items": [
              "导入配置支持从文件加载，新增\"从文件加载\"按钮，使用 uTools 原生文件选择对话框选取 JSON 配置文件",
              "导出配置使用 uTools 原生保存文件对话框（showSaveDialog），替代浏览器 Blob 下载方式",
              "导入/导出操作完成后显示通知提示"
            ]
          },
          {
            "category": "改进",
            "type": "improve",
            "items": [
              "复制导出配置使用 uTools 原生 copyText API，兼容非 uTools 环境降级为 navigator.clipboard",
              "按钮点击事件增加 stopPropagation 防止事件冒泡"
            ]
          }
        ]
      },
      {
        "version": "1.4.0",
        "changes": [
          {
            "category": "新增",
            "type": "new",
            "items": [
              "收藏夹叶子节点三点菜单和右键菜单功能",
              "编辑对话框支持查看原始功能名称和修改备注名称",
              "文件夹重命名改用编辑对话框"
            ]
          }
        ]
      }
    ]
  },
  {
    "date": "2026-05-24",
    "versions": [
      {
        "version": "1.3.0",
        "changes": [
          {
            "category": "新增",
            "type": "new",
            "items": [
              "收藏夹叶子节点增加三点菜单按钮和右键菜单，支持编辑、上移、下移、删除操作",
              "编辑对话框可查看原始功能名称（只读）和修改备注名称",
              "文件夹重命名也改用编辑对话框，与叶子节点编辑体验统一"
            ]
          }
        ]
      },
      {
        "version": "1.2.1",
        "changes": [
          {
            "category": "改进",
            "type": "improve",
            "items": [
              "收藏弹窗增加\"功能名称\"只读展示行，方便用户对照原名填写备注名"
            ]
          }
        ]
      },
      {
        "version": "1.2.0",
        "changes": [
          {
            "category": "新增",
            "type": "new",
            "items": [
              "收藏时支持自定义备注名，收藏弹窗顶部增加备注名输入框，placeholder 显示工具原名，留空则使用原名",
              "收藏夹列表中优先显示自定义备注名"
            ]
          }
        ]
      },
      {
        "version": "1.1.11",
        "changes": [
          {
            "category": "修复",
            "type": "fix",
            "items": [
              "修复点击一级目录时未自动打开第一个叶子节点的问题"
            ]
          }
        ]
      },
      {
        "version": "1.1.10",
        "changes": [
          {
            "category": "新增",
            "type": "new",
            "items": [
              "收藏夹支持拖动子项到其他文件夹头部实现跨文件夹移动，拖入时文件夹头部高亮提示"
            ]
          }
        ]
      },
      {
        "version": "1.1.9",
        "changes": [
          {
            "category": "修复",
            "type": "fix",
            "items": [
              "修复收藏弹窗选择文件夹后不自动关闭的问题（addFavorite 修改响应式数据触发弹窗重绘干扰 v-if 卸载，改为先关闭弹窗再 nextTick 延迟修改数据）"
            ]
          }
        ]
      },
      {
        "version": "1.1.8",
        "changes": [
          {
            "category": "修复",
            "type": "fix",
            "items": [
              "修复收藏弹窗选择文件夹或创建并收藏后弹窗未自动关闭的问题"
            ]
          }
        ]
      },
      {
        "version": "1.1.7",
        "changes": [
          {
            "category": "修复",
            "type": "fix",
            "items": [
              "修复\"创建并收藏\"按钮只创建文件夹但未执行收藏和关闭弹窗的问题（子组件内修改响应式数据后 emit 事件丢失，改为由父组件统一处理创建+收藏+关闭流程）"
            ]
          }
        ]
      },
      {
        "version": "1.1.6",
        "changes": [
          {
            "category": "改进",
            "type": "improve",
            "items": [
              "收藏弹窗重新设计：底部直接显示\"新建文件夹并收藏\"输入区域，输入名称后点击\"创建并收藏\"一步完成新建+收藏，无需先新建再选择",
              "点击上方已有文件夹同样直接完成收藏并关闭弹窗"
            ]
          }
        ]
      },
      {
        "version": "1.1.5",
        "changes": [
          {
            "category": "修复",
            "type": "fix",
            "items": [
              "修复收藏时无法新建分组的问题（FolderSelectModal 缺少新建文件夹入口）",
              "修复收藏夹删除、重命名、移动文件夹功能无法使用的问题（provide 缺少 renameFavoriteFolder/deleteFavoriteFolder/moveFavoriteFolderUp/moveFavoriteFolderDown 函数）",
              "修复通知组件渲染报错的问题（provide 缺少 notifications 对象）"
            ]
          },
          {
            "category": "新增",
            "type": "new",
            "items": [
              "收藏夹内收藏项支持拖动排序（同文件夹内排序、跨文件夹移动）"
            ]
          }
        ]
      },
      {
        "version": "1.1.4",
        "changes": [
          {
            "category": "改进",
            "type": "improve",
            "items": [
              "存储层从 utools.db（底层文档 API）迁移至 utools.dbStorage（高层键值 API），自动管理 _rev 版本号，消除手动 _rev 管理的冲突风险",
              "消除 db + localStorage 双写策略，改为单一数据源，避免两处存储数据不一致",
              "localStorage 仅作为非 uTools 环境（开发调试）的兜底方案"
            ]
          }
        ]
      },
      {
        "version": "1.1.3",
        "changes": [
          {
            "category": "修复",
            "type": "fix",
            "items": [
              "修复设置页面更新日志无法展开查看的问题（CHANGELOG 数据非响应式，点击版本号无反应）",
              "修复更新日志条目圆点颜色不生效的问题（CSS 类名 improve/fix 与数据不匹配）"
            ]
          },
          {
            "category": "改进",
            "type": "improve",
            "items": [
              "补充 CHANGELOG 数据：新增 v1.1.0、v1.1.1、v1.1.2 版本记录"
            ]
          }
        ]
      },
      {
        "version": "1.1.2",
        "changes": [
          {
            "category": "改进",
            "type": "improve",
            "items": [
              "清理旧架构冗余文件：index.html、index.js、lib/lucide.min.js"
            ]
          }
        ]
      },
      {
        "version": "1.1.1",
        "changes": [
          {
            "category": "修复",
            "type": "fix",
            "items": [
              "修复 package.json 版本号与 plugin.json/constants.js 不一致的问题",
              "修复 plugin.json 缺少 JSON 工具搜索入口的问题（新增 json/JSON 指令）",
              "修复 useUtools dbGet 对 utools.db 数据双重解析的问题",
              "修复 FrequentList 高频页面图标无法渲染的问题（getIcon 返回字符串而非组件）",
              "修复 FavoritesList 收藏页面图标无法渲染的问题（同上）",
              "修复 TreeItem 目录排序绕过响应式系统直接读取 localStorage 的问题，改用 inject('settings')",
              "修复 useNotification 通知定时器未清理导致新通知被旧定时器误关的问题"
            ]
          },
          {
            "category": "改进",
            "type": "improve",
            "items": [
              "useHosts 依赖注入（useNotification/useToolUsage）移至模块顶层，语义更清晰",
              "FavoritesList 收藏夹菜单功能实现：支持重命名、上移、下移、删除文件夹",
              "FavoritesList 右键菜单和三点菜单使用 Lucide 图标（Pencil/ArrowUp/ArrowDown/Trash2）",
              "清理旧架构冗余文件：lib/lucide.min.js、根目录 index.html/index.js、test_debug.js/test_format.js"
            ]
          }
        ]
      },
      {
        "version": "1.1.0",
        "changes": [
          {
            "category": "新增",
            "type": "new",
            "items": [
              "采用 Vue 3 + Vite 工程化架构，替代原有纯 HTML/JS/CSS 架构",
              "引入 Vue 3 Composition API + script setup 组件化开发模式",
              "引入 lucide-vue-next 图标库替代 CDN 方式加载 Lucide Icons",
              "创建 composables 组合式函数体系（useUtools、useFavorites、useToolUsage、useSettings、useNotification、useHosts）",
              "创建 utils 工具函数模块（constants、formatters、jsonTools）",
              "创建 15 个 Vue 组件（TreeItem、FavoritesList、FrequentList、CasePanel、FormatPanel、JsonPanel、Base64Panel、TimestampPanel、HostsPanel、NotificationArea、SettingsModal、PromptDialog、ConfirmDialog、FolderSelectModal）",
              "Vite 构建配置，自动复制 plugin.json、preload.js、logo.png 到 dist/ 目录",
              "支持 npm run dev 开发热更新和 npm run build 生产构建"
            ]
          },
          {
            "category": "改进",
            "type": "improve",
            "items": [
              "项目源码迁移至 src/ 目录，构建输出至 dist/ 目录",
              "通过 provide/inject 实现跨组件状态共享",
              "版本号从 1.0.2 递增至 1.1.0（MINOR：向下兼容的功能性新增）"
            ]
          }
        ]
      }
    ]
  },
  {
    "date": "2026-05-23",
    "versions": [
      {
        "version": "1.0.2",
        "changes": [
          {
            "category": "改进",
            "type": "improve",
            "items": [
              "采用语义化版本控制规范（Semantic Versioning 2.0.0）",
              "版本号格式从 YY.M.N 改为 MAJOR.MINOR.PATCH",
              "参考文档：https://semver.org/lang/zh-CN/"
            ]
          }
        ]
      },
      {
        "version": "1.0.1",
        "changes": [
          {
            "category": "修复",
            "type": "fix",
            "items": [
              "统一版本号：plugin.json、APP_VERSION、CHANGELOG 三处版本号保持一致",
              "plugin.json 增加 pluginSetting 配置（single: true, height: 544）",
              "plugin.json 增加 hosts-manager 功能入口（指令：hosts、hosts文件）",
              "plugin.json 更新 description 增加 Hosts文件管理描述",
              "将 about 页面的 emoji 图标（🦞）替换为 Lucide 图标（terminal），符合图标规范"
            ]
          }
        ]
      }
    ]
  }
]
