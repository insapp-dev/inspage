import type { ReactNode, ComponentType } from 'react';

/**
 * 组件树节点 —— inspage 与程序主体之间的核心契约（技术方案 4.1）
 */
export interface ComponentNode {
  /** 节点唯一 id */
  id: string;
  /** 组件类型标识，对应组件注册表中的 type */
  type: string;
  /** 组件配置：内容 + 数据源 + 筛选条件 */
  props: Record<string, unknown>;
  /** 样式（可编辑项由组件 styleSchema 声明） */
  style: Record<string, unknown>;
  /** 嵌套子节点（容器类组件使用） */
  children?: ComponentNode[];
  /** 是否标记为可编辑内容节点（供消费方使用） */
  editable?: boolean;
  /** content-only：只改内容、样式锁定；full：内容与样式都可改 */
  editMode?: 'content-only' | 'full';
  /** 数据绑定点名，如 title / cover / content */
  binding?: string;
  /** 数据引用组件声明的数据源类型 */
  slotOf?: string;
  /** 数据绑定配置（渲染模式 / 数据源 / 字段绑定表）；随 JSON 输出给后端 */
  dataConfig?: ComponentDataConfig;
  /** 组件的语义标签，由组件定义决定（用户不选）；随节点复制，供消费方渲染 */
  tag?: ComponentTag;
  /** 该 section 内 container 的形态；默认 container */
  containerMode?: ContainerMode;
  /**
   * @deprecated 复用组件已改为站点级资源，由 InspageBuilder 的 reusableComponents 参数注入。
   * 该标记不再决定「动态组件」面板内容；保留字段仅为兼容旧 JSON。
   */
  reusable?: boolean;
  /** 复用模板在面板上的显示名（模板节点可用）；缺省时用组件定义的 label */
  reusableName?: string;
  /** 复用描述：由用户自己填写，说明这个模板的用途；显示在「动态组件」卡片上 */
  reusableDescription?: string;
}

/**
 * 组件的语义标签，由 ComponentDefinition.tag 声明，用户不可修改。
 * 普通区块一律 section；特殊组件按用途声明（页脚 footer、导航 nav 等）。
 */
export type ComponentTag = 'header' | 'footer' | 'section' | 'nav' | 'main' | 'aside' | 'article' | 'div';

/** 每个 section 内的 Bootstrap 容器形态 */
export type ContainerMode = 'container' | 'container-fluid' | 'container-sm' | 'container-md' | 'container-lg' | 'container-xl' | 'container-xxl';

/** 组件缩略图标识：具体形态在重新构建组件时定义；这里保持开放字符串以便自由命名 */
export type ComponentThumbnail = string;

/**
 * 属性面板字段 schema —— 由 ComponentDefinition.propsSchema / styleSchema 驱动
 * 0 代码属性面板据此自动生成表单控件
 */
export type FieldType =
  | 'text'
  | 'textarea'
  | 'number'
  | 'boolean'
  | 'select'
  | 'color'
  | 'image'
  /** 分段按钮：几个互斥选项，点击即选，比下拉直观（对齐、数量等） */
  | 'segmented'
  /** 色块：一排颜色方块供点选（背景色等） */
  | 'swatch'
  /** 间距组：水平/垂直两个输入框合并成一组，值为 { x?, y? } */
  | 'spacing'
  /** 九宫格方位选择：3×3 无文字方块，值为 CSS background-position 关键字 */
  | 'position-grid'
  /** Bootstrap 图标选择：网格点选，值为图标名（如 arrow-right），空串表示无 */
  | 'icon'
  /** Bootstrap 按钮样式：用真实 btn/btn-outline-* 外观预览选择，值为 variant（如 primary / outline-primary） */
  | 'button-style'
  /** Bootstrap text-bg-* 背景色：主题色块点选，值为 variant（如 primary / light），空串表示无背景 */
  | 'bg-variant'
  /** 导航菜单组数组：每组一个标题 + 若干链接，用图标按钮增删组/链接 */
  | 'menu-groups';

/**
 * 导航菜单组（多列 footer 用）：一个组 = 标题 + 链接列表。
 * 链接文字/地址就地编辑，标题点文字直接改。
 */
export interface MenuGroup {
  title: string;
  links: Array<{ text: string; href: string }>;
}

export interface FieldSchema {
  /** 字段名，对应 props / style 的 key */
  key: string;
  /** 面板显示名 */
  label: string;
  type: FieldType;
  /**
   * 字段归属：
   * - component（默认）：组件自身形态，显示在右侧设置面板；
   * - content：内容字段，不在右侧面板显示，由内容槽浮层 / 就地输入编辑。
   */
  scope?: 'component' | 'content';
  /**
   * select / segmented / swatch 类型的选项：
   * - icon：segmented 的图标名；
   * - color：swatch 色块显示的 CSS 颜色（如按钮 variant 对应的实际色）；
   * - outlined：色块显示为描边款（对应 Bootstrap outline-* 按钮）。
   */
  options?: Array<{
    label: string;
    value: string | number;
    icon?: string;
    color?: string;
    outlined?: boolean;
  }>;
  /** 默认值 */
  default?: unknown;
  /** 数值范围 */
  min?: number;
  max?: number;
  step?: number;
  /** 帮助文本 */
  hint?: string;
}

/** 一组字段组成一个 schema（分组展示） */
export interface FieldGroupSchema {
  title?: string;
  fields: FieldSchema[];
}

/** 属性面板 schema：可编辑字段集合 */
export interface PropsSchema {
  groups: FieldGroupSchema[];
}

/**
 * 内容槽：组件内一处可点击就地编辑的内容单元（如一个按钮、一张图片、一个特性条目）。
 * 编辑态下点击它 → 弹出 Popover，浮层里渲染 fields 指向的字段控件；
 * 非编辑态 / 正式渲染时不产生任何编辑器痕迹。
 */
export interface ContentSlot {
  /** 槽位唯一标识（组件内唯一），如 button / image / item1 */
  key: string;
  /** 浮层标题，如「主按钮」「图片」 */
  label: string;
  /** 该槽要编辑的内容字段 key 列表，须在 propsSchema 中声明且 scope=content */
  fields: string[];
  /**
   * 把若干字段合并渲染成一个 Bootstrap InputGroup（如按钮「文字 + 图标」同一行）。
   * 每个子数组是一组字段 key；组内字段以 compact 模式渲染（无 label / mb-3）。
   */
  inputGroups?: string[][];
  /**
   * 可增删的扁平链接列表（如 nav1Text/nav1Href）。
   * 设置后该槽不再按固定 fields 渲染，而是把同前缀的链接当列表：
   * 加号追加一对字段、每项删除按钮移除一对字段，文字与链接分成独立输入框。
   */
  repeatable?: {
    /** props key 前缀，如 nav → nav1Text / nav1Href */
    prefix: string;
    /** 浮层显示名 */
    label: string;
    /** 新增链接时的默认地址 */
    defaultHref?: string;
  };
  /** 浮层标题下的一句话说明（可选） */
  hint?: string;
}

/**
 * 动态组件的数据绑定接口（包内只保留接口定义，技术方案 5.2 / 5.3）
 * 注意：筛选/排序/条件/项模板等实际逻辑不在包内实现，属程序主体。
 */
export type DataSource = 'page' | 'article' | 'category' | 'tag' | 'site';

export interface DataBinding {
  /** 声明可绑哪些数据源 */
  sources: DataSource[];
}

/* ============================================================================
 * 数据绑定配置（编辑态存取 + 输出给后端；包内不实现请求 / 筛选 / 渲染）
 * ==========================================================================*/

/** 渲染模式：决定后端何时刷新该组件的数据。编辑态两种模式都取最新数据。 */
export type RenderMode = 'dynamic' | 'static';

/** 数据形态：auto 由取数结果自动识别（对象=单条 / 数组=列表），object/array 为手动覆盖 */
export type DataShape = 'auto' | 'object' | 'array';

/** 数据字段类型：决定该字段能拖到哪类可编辑部件（拖放时做类型匹配） */
export type DataFieldKind = 'text' | 'html' | 'image' | 'link' | 'number' | 'boolean';

/** 从 API 结果里解析出的一个可绑定数据字段 */
export interface DataFieldInfo {
  /** 字段名 / 路径，如 title、cover.url；作为绑定占位符 {{key}} 的 key */
  key: string;
  /** 面板显示名，默认同 key */
  label: string;
  /** 字段值类型，决定能拖到哪些组件字段 */
  kind: DataFieldKind;
  /** 示例值（取列表首条 / 对象的值），仅用于面板预览，不写进 JSON */
  sample?: unknown;
}

/** 单个字段绑定：组件内容字段 key → 数据字段引用 */
export interface FieldBinding {
  /** 数据源 id（对应 fetchData 的 sourceId） */
  sourceId: string;
  /** 数据字段 key（对应 {{key}} 占位符） */
  field: string;
  /** 字段类型（冗余存储，便于后端与面板判断，不必重新推断） */
  kind: DataFieldKind;
  /**
   * 列表形态下取第几条数据作为「项模板」的预览值；编辑态用它在页面上显示真实数据。
   * 不写进渲染语义——正式渲染由后端按同一绑定对每条数据项填充。
   */
  itemIndex?: number;
}

/**
 * 组件数据配置：挂在 ComponentNode.dataConfig 上，随 JSON 输出给后端。
 * 绑定值本身写进 props 的 {{field}} 占位符；这里存的是"绑了什么"的元信息。
 */
export interface ComponentDataConfig {
  /** 数据源 id；空表示未启用数据绑定（静态组件） */
  sourceId?: string;
  /** 渲染模式，默认 dynamic */
  renderMode?: RenderMode;
  /** 数据形态，默认 auto */
  shape?: DataShape;
  /** 从结果体里取数据的路径，如 data.items；空表示结果本身即数据 */
  path?: string;
  /** 字段绑定表：组件 props 字段 key → 绑定 */
  bindings?: Record<string, FieldBinding>;
}

/**
 * 图片上传接口配置：由程序主体在实例化编辑器时通过参数注入（后台/宿主侧）。
 * 包内不实现上传服务，也不提供前台配置 UI，只负责按此配置上传并把返回的 URL 写回字段。
 */
export interface ImageUploadConfig {
  /** 上传接口地址；为空表示未配置，上传按钮不可用 */
  url: string;
  /** 表单里的文件字段名，默认 file */
  fieldName?: string;
  /** 额外请求头（如鉴权信息），由程序主体注入 */
  headers?: Record<string, string>;
  /**
   * 响应中图片 URL 的路径，如 data.url；默认 url。
   * 传空字符串表示接口直接返回 URL 字符串。
   */
  responsePath?: string;
}

/** host 提供的数据源选项（供面板下拉选择） */
export interface DataSourceOption {
  id: string;
  label: string;
  /** 可选形态提示，最终以 auto 识别结果为准 */
  shape?: 'object' | 'array';
}

/**
 * 组件的一个可绑定目标字段。由 ComponentDefinition 声明，告诉编辑器
 * "哪个 props 字段能接收哪类数据"，从而约束拖拽匹配（如 link 只能落到 Href）。
 */
export interface BindTarget {
  /** 组件 props 字段 key；绑定值（{{field}} 占位符）写入这里 */
  field: string;
  /** 面板显示名，如「按钮1链接」「主标题」 */
  label: string;
  /** 能接收的数据字段类型 */
  accept: DataFieldKind[];
  /** 可选：说明文字，如「只改链接，不改按钮文字」 */
  hint?: string;
}

/** 编辑器内直接编辑所需的上下文；只在 editor 模式下存在 */
export interface EditorRenderContext {
  nodeId: string;
  selected: boolean;
  /** 更新一个 props 字段（值可为文字、选项值等任意类型） */
  setField: (key: string, value: unknown) => void;
  /** 一次写入多个字段；remove 里的 key 同时删除（用于列表增删） */
  setFields?: (patch: Record<string, unknown>, remove?: string[]) => void;
  /** 删除若干 props 字段 */
  removeFields?: (keys: string[]) => void;
  /** 交换两组字段的值与绑定元信息（列表排序用，保持绑定跟着位置走） */
  swapFields?: (a: string[], b: string[]) => void;
  /** 当前组件的字段 schema：内容浮层据此渲染字段控件 */
  fields?: FieldSchema[];
  /**
   * 全局浮层状态：当前打开的内容槽 key（`nodeId:slotKey`），同一时刻最多一个。
   * 由编辑器统一管理，保证 Popover 互斥；传 null 表示全部关闭。
   */
  openSlotKey?: string | null;
  /** 打开/关闭内容槽浮层；支持函数式更新以避免多个浮层间的关闭竞态 */
  setOpenSlotKey?: (update: string | null | ((prev: string | null) => string | null)) => void;
  /** 该字段绑定的数据（若有），编辑态显示标记；field key → 绑定描述 */
  fieldBindings?: Record<string, { field: string; sourceId: string }>;
  /** 解绑某字段 */
  onUnbindField?: (fieldKey: string) => void;
}

/** 渲染上下文（技术方案 6.4） */
export interface RenderContext {
  /** editor：包内即时预览；static-build / dynamic：程序主体发布渲染 */
  mode: 'editor' | 'static-build' | 'dynamic';
  /** 数据绑定值，注入 {{key}} 占位符 */
  pageData?: Record<string, unknown>;
  /** 数据引用解析回调，由程序主体提供 */
  resolveReference?: (ref: DataReference) => unknown;
  /** 编辑器内就地编辑上下文；正式渲染时不存在 */
  editor?: EditorRenderContext;
  /**
   * 编辑态：按节点的数据绑定取到注入值（{{field}} → 实际值）。
   * 由编辑器注入，供 NodeContent 把该节点的数据 merge 进 pageData 预览。
   * 正式渲染时不存在（后端自行解析绑定）。
   */
  resolveBindingData?: (node: ComponentNode) => Record<string, unknown> | undefined;
}

/** 数据引用描述 */
export interface DataReference {
  source: DataSource;
  filters?: Record<string, unknown>;
  limit?: number;
}

/** 组件 render 函数签名：返回 React 节点由编辑器渲染；HTML 由 renderWithContext 输出 */
export type ComponentRender = (
  props: Record<string, unknown>,
  style: Record<string, unknown>,
  children: ReactNode,
  ctx: RenderContext,
) => ReactNode;

/**
 * 可插拔组件协议（技术方案 5.2）
 * 内置组件与用户自定义组件走同一套协议。
 */
export interface ComponentDefinition {
  /** 唯一类型标识 */
  type: string;
  /** 编辑器显示名 */
  label: string;
  /** 简短说明：显示在组件选择器卡片上，让人一眼知道这个组件的用途 */
  description?: string;
  /** 组件分类（面板分组） */
  category: 'layout' | 'content' | 'data' | 'footer';
  /** 语义标签：该组件在页面里用的 body 子级标签；默认 section，特殊组件声明 footer/nav 等。用户不可改 */
  tag?: ComponentTag;
  /** 图标（emoji 或字符，兼容旧调用；面板优先显示 thumbnail） */
  icon?: string;
  /** 组件缩略图标识：编辑器面板用它渲染迷你结构预览，而不是图标+文字 */
  thumbnail?: ComponentThumbnail;
  /** 可编辑字段 → 0 代码属性面板由此生成 */
  propsSchema: PropsSchema;
  /** 拖入页面后直接显示在组件框内的字段（原地编辑，不必打开右侧面板） */
  inlineEditFields?: string[];
  /** 可点击文字直接输入并回车/失焦保存的字段（Mobirise 式就地编辑） */
  inlineTextEditFields?: string[];
  /** 内容槽：点击内容就地弹 Popover 编辑的单元（按钮 / 图片 / 条目等） */
  contentSlots?: ContentSlot[];
  /**
   * 声明哪些内容字段可被数据绑定，以及各字段接受的数据类型。
   * 不声明时编辑器按 content 字段的类型做推断（向后兼容）。
   */
  bindTargets?: BindTarget[];
  /** 可编辑样式项 */
  styleSchema?: PropsSchema;
  defaultProps: Record<string, unknown>;
  defaultStyle?: Record<string, unknown>;
  /** 子节点策略：none 无 / fixed 固定结构 / free 自由增删 */
  children: 'none' | 'fixed' | 'free';
  /** 是否为动态组件（静态组件省略 / false） */
  dynamic?: boolean;
  /** 动态组件的数据绑定接口 */
  dataBinding?: DataBinding;
  /** 渲染函数 */
  render: ComponentRender;
  /** 额外的 className（照搬 Bootstrap 官方类，由组件定义声明） */
  className?: string;
}

/** 组件渲染器组件类型（注册表提供一个通用渲染器） */
export type ComponentRenderer = ComponentType<{
  node: ComponentNode;
  ctx: RenderContext;
}>;

/**
 * 核心输出：结构化组件树 JSON（技术方案 7.1 / 7.2）
 * 这是 inspage 交给服务端的主要产物，可再编辑、可版本化。
 */
export interface ComponentTreeJSON {
  /** schema 版本 */
  version: string;
  /** 组件树 */
  tree: ComponentNode[];
  /** 数据绑定值（可选） */
  data?: Record<string, unknown>;
  /** 导出的组件类型清单（便于服务端校验） */
  componentTypes: string[];
  /** 导出时间 */
  exportedAt: string;
}

/** 编辑器对外 props：单一编辑器，没有 layout / page 模式切换 */
export interface InspageBuilderProps {
  /** 组件树（受控） */
  value: ComponentNode[];
  /** 树变化回调 */
  onChange: (tree: ComponentNode[]) => void;
  /** 数据绑定值（可选） */
  data?: Record<string, unknown>;
  /** 数据变化回调 */
  onDataChange?: (data: Record<string, unknown>) => void;
  /**
   * 数据源清单（由程序主体提供），供「数据设置」面板下拉选择。
   * 不传则数据设置面板只显示渲染模式，不显示取数入口。
   */
  dataSources?: DataSourceOption[];
  /**
   * 取数函数（由程序主体提供，内部调用服务端设置的 API）。
   * 编辑器只消费返回的数据，不负责请求本身、筛选、排序或鉴权。
   * 取数结果交由 binding.ts 解析为字段列表与注入值。
   */
  fetchData?: (sourceId: string) => Promise<unknown> | unknown;
  /**
   * 全站复用组件模板（站点级资源，跨页面共享），由程序主体提供。
   * 「动态组件」标签页的内容完全来自这里；编辑器不再从当前页面树里收集模板。
   * 与 dataSources / fetchData 一样，是 host 注入的渲染/编辑配置参数，不写进页面 JSON。
   * 模板节点的 id 即其来源组件 id，编辑器据此判断某个页面组件是否已存为模板。
   */
  reusableComponents?: ComponentNode[];
  /** 复用模板增删时通知 host 持久化（站点级），编辑器自身不负责持久化 */
  onReusableComponentsChange?: (templates: ComponentNode[]) => void;
  /**
   * 图片上传接口配置（站点级设置，与取数配置一样由 host 注入）。
   * 上传服务本身由程序主体实现；这里只保存接口地址与解析约定。
   */
  imageUpload?: ImageUploadConfig;
  /**
   * 用户扩展组件（站点级，由程序主体从自己项目的组件目录 import 后注入）。
   * 与内置组件走同一套 ComponentDefinition 协议；同名 type 覆盖内置组件，便于定制替换。
   * 包内 src/components/ 只是随包发布的内置组件区，用户不应修改它——扩展一律通过这里注入。
   * 与 dataSources / reusableComponents / imageUpload 一样，是 host 注入的配置参数，不写进页面 JSON。
   */
  components?: ComponentDefinition[];
  /** 组件注册表（不传则用全局默认注册表）；一般无需指定，扩展组件用 components 即可 */
  registry?: ComponentRegistryLike;
  /** 编辑器根元素额外 className */
  className?: string;
}

/** @deprecated 使用 InspageBuilderProps；保留别名避免破坏旧调用方 */
export type InspectorBuilderProps = InspageBuilderProps;

/** 注册表接口（供 InspectorBuilder 使用，避免循环依赖） */
export interface ComponentRegistryLike {
  get(type: string): ComponentDefinition | undefined;
  list(): ComponentDefinition[];
  listByCategory(category: ComponentDefinition['category']): ComponentDefinition[];
}
