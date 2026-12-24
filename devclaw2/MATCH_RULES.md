# DevClaw 匹配规则表

> 版本：v1.18.0（2026-12-24）
> 说明：以下为 v1.18.0 新增的 18 条 uTools 匹配规则，当前工程共 22 条匹配规则（含原有 4 条）。

## 新增匹配规则（18 条）

| 序号 | 分类 | 对应功能（feature.code） | 匹配类型 | 匹配指令（label） | 触发示例 | 触发后效果 |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | 格式化 | `format-js` | `regex` | JS格式化 | `const a = 1; console.log(a)` | 进入 JS 压缩/格式化面板，代码自动回填输入框 |
| 2 | 格式化 | `format-js-obfuscate` | `regex` | JS混淆 | `function foo() { return 1; }` | 进入 JS 混淆加密面板，代码自动回填输入框 |
| 3 | 格式化 | `format-css` | `regex` | CSS格式化 | `body{margin:0;}` | 进入 CSS 压缩/格式化面板，代码自动回填输入框 |
| 4 | 格式化 | `format-xml` | `regex` | XML格式化 | `<root><item id="1">First</item></root>` | 进入 XML 排序/压缩/格式化面板，代码自动回填输入框 |
| 5 | 格式化 | `format-sql` | `regex` | SQL格式化 | `select a,b from t where a=1` | 进入 SQL 压缩/格式化面板，SQL 自动回填输入框 |
| 6 | 格式化 | `format-python` | `regex` | Python格式化 | `def hello(): print("hi")` | 进入 Python 格式化面板，代码自动回填输入框 |
| 7 | 格式化 | `format-html` | `regex` | HTML格式化 | `<div><span>x</span></div>` | 进入 HTML 格式化面板，代码自动回填输入框 |
| 8 | 格式化 | `format-java` | `regex` | Java格式化 | `public class A { public static void main(String[] args) {} }` | 进入 Java 格式化面板，代码自动回填输入框 |
| 9 | 格式化 | `format-csharp` | `regex` | C#格式化 | `using System; namespace Foo { class A {} }` | 进入 C# 格式化面板，代码自动回填输入框 |
| 10 | 格式化 | `format-php` | `regex` | PHP格式化 | `<?php echo 1;` | 进入 PHP 格式化面板，代码自动回填输入框 |
| 11 | 格式化 | `format-c` | `regex` | C语言格式化 | `#include <stdio.h> int main() { return 0; }` | 进入 C 语言格式化面板，代码自动回填输入框 |
| 12 | 格式化 | `format-ruby` | `regex` | Ruby格式化 | `def hello` | 进入 Ruby 格式化面板，代码自动回填输入框 |
| 13 | 格式化 | `format-perl` | `regex` | Perl格式化 | `use strict; my $x = 1;` | 进入 Perl 格式化面板，代码自动回填输入框 |
| 14 | 格式化 | `format-vbscript` | `regex` | VBScript格式化 | `Option Explicit` | 进入 VBScript 格式化面板，代码自动回填输入框 |
| 15 | 时间戳 | `timestamp` | `regex` | 日期转时间戳 | `2026-12-24 10:30:00`（也支持 `2026-12-24`、`2026/12/24`、ISO 时间） | 进入时间戳转换面板，日期自动回填输入框，点击「互转」即可转换 |
| 16 | 路由 | `route-manager` | `regex` | 路由设置 | `route add 10.0.0.1 mask 255.255.255.255 192.168.1.1`（支持 `route delete` 及多行命令） | 进入路由设置并打开「批量导入路由」弹窗预填命令（不自动执行；无项目时预填到新建项目弹窗） |
| 17 | 贴图 | `screenshot-pin` | `img` | 贴图 | 在 uTools 搜索框粘贴或拖入一张图片 | 隐藏主窗口并直接生成图片贴图置顶显示 |
| 18 | 贴图 | `screenshot-pin` | `over` | 文字贴图 | `hello world` | 隐藏主窗口并直接生成文字贴图置顶显示 |

## 原有匹配规则（4 条，供对照）

| 序号 | 对应功能（feature.code） | 匹配类型 | 匹配指令（label） | 触发示例 |
| --- | --- | --- | --- | --- |
| 1 | `json-tools` | `regex` | JSON格式化 | `{"a":1}` |
| 2 | `case-convert` | `over` | 大小写转换 | `hello world` |
| 3 | `base64` | `over` | Base64编码/解码 | `aGVsbG8=` |
| 4 | `timestamp` | `regex` | 时间戳转换 | `1704038400` |

## 备注

- `regex` 匹配规则作用于 uTools 搜索框输入/粘贴的文本，命中后会进入对应功能并按各面板的 `pendingText` 逻辑回填输入。
- `over` 匹配规则会匹配任意单行文本，因此同一段文本可能同时出现「大小写转换」「Base64编码/解码」「文字贴图」等匹配结果。
- 贴图的 `over` 与 `img` 匹配使用 `onPluginEnter` 的 `action.payload` 直接创建贴图，不写入 `pendingText`。
- 如需查看或调整正则规则，请编辑 `plugin.json` 中对应功能的 `cmds` 配置；修改后需在 uTools 开发者工具中对开发工程重新「卸载（开发模式）→ 安装（开发模式）」以刷新元数据。
