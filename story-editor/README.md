# 分支剧本编辑器（story-editor）

本地运行的 **分支剧本 / 剧情树** 可视化编辑器，用于读写与旧工具（如 `卡塔西斯JSON` 目录下）一致的 **`卡塔西斯*.json`** 格式：根节点为 **JSON 数组**，每个节点含 `child` 子树及 `domid`、`datatype`、`txtvalue`、`gotomainline` 等字段；未知键在解析后会保留，便于无损往返。

## 技术栈

- **React 19** + **TypeScript** + **Vite 8**
- **@xyflow/react**（关系图：结构边 + 跳转边）
- **@dnd-kit**（树侧子节点排序）

## 环境要求

- **Node.js**（建议当前 LTS），用于安装依赖与构建。
- **现代浏览器**。打开/保存文件时：
  - 支持 **File System Access API**（如 Chromium 系）时可记住文件句柄，保存写回原文件；
  - 否则回退为传统文件选择 / 下载保存。

## 快速开始

```bash
cd story-editor
npm install
npm run dev
```

浏览器访问终端提示的本地地址（一般为 `http://localhost:5173`）。

```bash
npm run build    # 类型检查 + 生产构建，输出 dist/
npm run preview  # 本地预览构建结果
```

## 功能概览

| 区域 | 说明 |
|------|------|
| **关系图** | 以树形布局展示节点；**父底 → 子顶** 为结构边；**右 → 左** 为 `gotomainline` 跳转边。可拖拽节点（位置会与会话内 `savedPositions` 合并保存）；可连线编辑结构/跳转；节点卡片可展开编辑常用字段，支持 **添加子节点**；展开/选中节点会提高叠放顺序，减少遮挡。 |
| **树与属性** | 左侧大纲树 + 右侧完整属性面板；子节点可拖拽排序；与关系图共用同一选中路径。 |
| **试玩** | 按子节点关系简单浏览当前文件中的剧情流（便于粗测结构）。 |
| **工程** | 「打开工程目录」批量载入多个 `卡塔西斯*.json`，用于跨文件查看 `gotomainline` 等引用关系。 |

工具栏：**打开 / 保存**、**添加根节点**、**格式化 JSON**、**写入 UTF-8 BOM**（与读入时是否含 BOM 可分别控制）。

## 数据格式（摘要）

- 根：**数组** `StoryNode[]`。
- 每个节点：`child: StoryNode[]` 必填（缺失时规范化为 `[]`）；`domid` 为文件内数字 id。
- `gotomainline` 为字符串：空表示顺接子节点；纯数字表示同文件内目标 `domid`；其它可作跨场景标识（由运行端解释）。

详细字段默认值见 `src/model/storyNode.ts` 中 `DEFAULT_KEYS`。

## 脚本：`test:roundtrip`

当 **`story-editor` 的上一级目录** 下存在文件夹 **`卡塔西斯JSON`**（与本编辑器目录同级），且其中有 **`卡塔西斯*.json`** 时，可验证「解析 → 规范化 `child` → 紧凑 `JSON.stringify`」是否与原始文本一致（不含 BOM 比较）：

```bash
npm run test:roundtrip
```

脚本内路径：`story-editor/scripts` → 上两级 → `卡塔西斯JSON`。若该目录不存在，脚本会报错退出。

## 目录结构（主要）

```
story-editor/
├── src/
│   ├── App.tsx              # 布局、Tab、全局状态
│   ├── components/          # StoryGraph、StoryTree、NodeInspector、PreviewPlayer 等
│   ├── io/fileAccess.ts     # 打开/保存与 File System Access 回退
│   └── model/               # storyNode、treePath、graphOps、whereClause
├── scripts/roundtrip.mjs    # JSON 往返校验（可选）
├── package.json
└── vite.config.ts
```

## 许可证

私有项目（`package.json` 中 `"private": true`）。如需开源再补充 LICENSE 即可。
