/**
 * @insapp-dev/inspage —— 前端可视化搭建编辑器包
 *
 * 对外契约（技术方案 7.1）：
 *   1. 编辑器 React 组件 InspageBuilder（单一编辑器，无 layout / page 模式）
 *   2. 组件注册 registerComponent（静态 + 动态走同一接口）
 *   3. 结构化 JSON 输出 exportJSON（核心输出）
 *   4. HTML 渲染 render（仅预览，非发布产物）
 *   5. 类型导出
 */

// 注意：编辑器 UI 样式需由消费者显式引入 `@insapp-dev/inspage/style.css`。
// 不在 JS 入口 import CSS，以保证 Node/SSR 端（如服务端 render()）可安全 import 本包。

// —— 编辑器组件 ——
export { InspageBuilder } from './builder/InspageBuilder';
export { PropertyPanel, InlineFields, FieldControl, findSchemaField } from './builder/PropertyPanel';
export { BlockThumbnail } from './builder/BlockThumbnail';
export * from './builder/treeOps';

// —— 组件注册 ——
export { ComponentRegistry, defaultRegistry, registerComponent, createRegistry } from './registry';

// —— 输出函数 ——
export { render, renderTree, renderPage, renderNode, exportJSON, interpolate } from './render';

// —— 数据绑定工具（编辑态解析取数结果；后端渲染可复用 FieldBinding 语义）——
export {
  getByPath,
  resolveRows,
  inferFieldKind,
  collectFields,
  parseData,
  dataToPageData,
  pageDataForBindings,
  getBindTargets,
  canBind,
} from './data/binding';

// —— 预置组件（一个组件一个文件夹，components/ 下只放组件）——
export { builtinComponents, registerBuiltins, heroComponents } from './components';
export { heroBlock } from './components/hero';
export { footerComponents } from './components/footers';
export {
  footerBasic, footerSocial, footerCentered, footerColumns, footerNewsletter,
} from './components/footers';
// —— 构建组件用的基础设施（core/，与编辑器、具体组件都解耦）——
export { defineComponent, schema, group, field, content, typedField, makeId } from './core/factory';
// —— Bootstrap 图标（通用能力：任意组件的 schema 声明 type='icon' 即可点选） ——
export { BootstrapIcon } from './core/BootstrapIcon';
export { BOOTSTRAP_ICONS, BOOTSTRAP_ICON_MAP, type BootstrapIcon as BootstrapIconData } from './core/bootstrapIcons';
export {
  styleToClasses,
  styleToBgClass,
  styleToHostStyle,
  baseStyleSchemaGroups,
  BOOTSTRAP_COLOR_VARS,
  BG_VARIANTS,
  mergeClasses,
} from './core/styleUtils';
export { EditableField } from './core/editable';
export { EditableSlot } from './core/EditableSlot';
export {
  sanitizeRichHTML,
  richTextToPlain,
  findRichElement,
  setRichTarget,
  getRichTarget,
} from './core/richText';

// —— 类型导出 ——
export type {
  ComponentNode,
  ComponentTag,
  ComponentThumbnail,
  ContainerMode,
  ComponentDefinition,
  ComponentRender,
  ComponentRenderer,
  ComponentTreeJSON,
  RenderContext,
  DataReference,
  DataBinding,
  DataSource,
  FieldSchema,
  FieldType,
  FieldGroupSchema,
  PropsSchema,
  ContentSlot,
  MenuGroup,
  EditorRenderContext,
  InspageBuilderProps,
  InspectorBuilderProps,
  ComponentRegistryLike,
  RenderMode,
  DataShape,
  DataFieldKind,
  DataFieldInfo,
  FieldBinding,
  ComponentDataConfig,
  DataSourceOption,
  BindTarget,
  ImageUploadConfig,
} from './types';
