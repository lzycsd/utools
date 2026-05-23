# DevClaw 插件修复计划

## 问题分析

通过检查项目代码，发现以下问题：

### 1. 构建配置问题
- Vite 构建后的文件在 `dist` 目录，但 `index.html` 引用的是根目录的 `index.js`
- 构建产物未正确复制到根目录

### 2. 脚本类型问题
- `index.html` 中使用了 `type="module"`，可能不被 uTools 支持

### 3. plugin.json 配置问题
- 缺少必要字段，如 `name`、`version` 等
- `cmds` 配置中使用了 `"type": "text"`，但根据 uTools 文档，应该使用 `"type": "over"` 或其他类型

### 4. 缺少构建产物
- 根目录缺少构建后的 `index.js` 文件

## 修复方案

### 1. 修复 vite 构建配置
- 修改 `vite.config.js`，确保构建产物输出到正确位置
- 配置单文件输出，确保 uTools 能正确加载

### 2. 修复 index.html
- 修正脚本引用路径
- 移除 `type="module"` 属性，使用普通脚本类型

### 3. 完善 plugin.json 配置
- 添加必要字段：`name`、`version`、`description`、`author` 等
- 修正 `cmds` 配置，使用正确的类型

### 4. 构建项目
- 运行 `npm run build` 构建项目
- 将构建产物复制到根目录

### 5. 测试插件
- 在 uTools 开发者工具中测试插件
- 确保所有功能正常运行

## 实施步骤

1. **修改 vite.config.js**：
   - 调整构建配置，确保输出单文件
   - 配置正确的输出路径

2. **修改 index.html**：
   - 修正脚本引用
   - 移除 `type="module"`

3. **修改 plugin.json**：
   - 添加必要字段
   - 修正 `cmds` 配置

4. **构建项目**：
   - 运行 `npm run build`
   - 复制构建产物到根目录

5. **测试插件**：
   - 在 uTools 开发者工具中打开插件
   - 测试所有功能

## 预期结果

修复后，DevClaw 插件应该能够在 uTools 中正常运行，包括：
- 大小写转换功能
- 格式化工具合集（按使用次数排序）
- Base64编码/解码功能
- 时间戳转换功能

所有功能应该能够正常工作，插件能够被 uTools 正确加载和运行。