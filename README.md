# @insapp-dev/inspage

**可嵌入网站程序的前端可视化页面编辑器**：React + Bootstrap 5.3 + dnd-kit。

编辑体验参考 Mobirise：从一张空白页开始，把组件按纵向 section 拖进去，点文字直接改，拖动手柄调整顺序，侧边面板可收起。但 inspage **不是独立 App，也不是静态站生成器**——它是可被网站程序消费的编辑器库，**核心输出是结构化组件树 JSON**；HTML 渲染只用于即时预览，不用于发布。

## 定位

- **单一编辑器**：没有 Layout / Page 模式切换；页面就是组件 section 的纵向列表。
- **Mobirise 式手感，JSON 式产物**：拖 block、排顺序、原地编辑；最终交给服务端的是 `ComponentTreeJSON`。
- **Bootstrap 5.3 对齐**：预置组件与官方类名 / react-bootstrap 组件保持一致。
- **一套属性机制**：组件 schema 自动生成组件框内的直接编辑项与右侧设置面板。
- **静态 + 动态组件**：动态组件只保留 `dynamic` 标记与数据绑定接口；筛选 / 排序 / 真实渲染由消费方实现。

## 明确不含

inspage 是编辑器库，不是完整网站程序。以下不在本包内：

- 后端服务、数据库、认证鉴权、权限角色
- 文章模块、发布系统、前台展示、多语言、设置与运维
- 动态组件的实际数据查询与渲染
- 静态站点文件生成（后续可作为独立“静态输出挂件”实现；当前不做）
- HTML 文件输出（当前开发预览只保留 JSON 导出）

## 本地开发（VSCode）

```bash
npm install
npm run dev        # 固定 3100 端口
```

浏览器打开 **http://127.0.0.1:3100/**。3000 端口不碰。

开发预览页**只有编辑器本身**，没有任何 demo header / 按钮。编辑内容直接挂在 `<body>` 子级——每个组件就是一个语义标签（默认 `<section>`），内部固定一个 Bootstrap `.container`，所见即所得。默认是空白页，页面上只有一个带 `＋` 的添加区：

1. 点页面上的 `＋` 添加区打开组件面板，点组件或拖入即添加；添加后添加区自动下移；
2. 标题 / 段落等文字直接在页面上点击输入，回车或失焦保存；
3. 按钮 / 图片 / 特性条目点击弹出 Popover，在浮层里改文字、链接、样式、动作；
4. 段悬浮操作条：`⋮⋮` 排序、`⚙` 打开右侧设置、`⧉` 复制、`×` 删除；
5. 右侧设置面板**只管组件自身形态**（图左/图右、列数、对齐、背景、容器宽度、样式），内容都在页面上改；两个 aside 都能收起，完整查看页面；
6. 每次编辑后，JSON 自动输出到浏览器 console，并写入项目根目录的 `inspage-staging.json`。

页面上**没有全局设置按钮**——每个组件通过自己悬浮条上的 `⚙` 打开设置。语义标签由**组件定义**决定、用户不可选：普通区块一律 `section`，特殊组件（页脚 `footer`、导航 `nav` 等）在组件定义里声明，标签随 JSON 输出。

其它命令：

```bash
npm run typecheck
npm run build
npm run preview
```

## 作为依赖使用

```tsx
import {
  InspageBuilder,
  registerComponent,
  exportJSON,
  type ComponentNode,
} from '@insapp-dev/inspage';
import '@insapp-dev/inspage/style.css';
import 'bootstrap/dist/css/bootstrap.min.css';
```

```tsx
<InspageBuilder
  value={tree}
  onChange={setTree}
  data={pageData}
  onDataChange={setData}
/>
```

```ts
// 核心输出：结构化 JSON，交给网站程序存储 / 消费
const json = exportJSON(tree, pageData);
```

自定义组件：

```ts
registerComponent({
  type: 'MyComponent',
  label: '我的组件',
  category: 'content',
  propsSchema: { groups: [{ fields: [{ key: 'title', label: '标题', type: 'text' }] }] },
  inlineEditFields: ['title'],
  inlineTextEditFields: ['title'],
  defaultProps: { title: '' },
  children: 'none',
  render: (props) => <div>{String(props.title)}</div>,
});
```

## 技术栈

| 用途 | 选型 |
| --- | --- |
| UI 框架 | React 18+ |
| 组件基石 | **Bootstrap 5.3**（稳定版）+ react-bootstrap 2.x |
| 拖拽搭建 | dnd-kit |
| 直接编辑 | schema 驱动的组件内编辑 + `contentEditable` 文字输入 |
| 侧边面板 | aside / Offcanvas 式滑入与收起 |
| 构建 | TypeScript + Vite（开发预览）/ tsup（库构建） |

## 状态

- [x] 包脚手架与构建配置
- [x] 核心协议与类型
- [x] 组件注册表与 14 个 Bootstrap 预置组件
- [x] 空白页 → 拖入组件 → 原地编辑 → 输出 JSON 的编辑器闭环
- [x] section 排序 / 复制 / 删除
- [x] 组件面板与设置面板可收起
- [x] `exportJSON` 核心输出与 `render` 预览
