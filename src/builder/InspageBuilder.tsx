import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Tab, Tabs } from 'react-bootstrap';
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import type { DragEndEvent, DragStartEvent } from '@dnd-kit/core';
import { Icon, IconButton } from './icons';
import { InlineFormatToolbar } from './InlineFormatToolbar';
import { IconPickerProvider } from './IconPickerContext';
import { ImageUploadProvider } from './ImageUploadContext';
import type {
  BindTarget,
  ComponentDataConfig,
  ComponentDefinition,
  ComponentNode,
  ComponentRegistryLike,
  ContainerMode,
  DataFieldKind,
  FieldBinding,
  InspageBuilderProps,
  RenderContext,
} from '../types';
import {
  getBindTargets,
  pageDataForBindings,
  parseData,
} from '../data/binding';
import {
  DataBindingProvider,
  type DataBindingApi,
  type FetchedData,
} from './DataBindingContext';
import { ComponentRegistry, defaultRegistry } from '../registry';
import { registerBuiltins } from '../components';
import { styleToBgClass, styleToHostStyle } from '../core/styleUtils';
import { interpolateDeep } from '../render';
import {
  cloneNode,
  createNode,
  findNode,
  insertNodeAt,
  instantiateTemplate,
  removeNode,
  updateNode,
} from './treeOps';
import { PropertyPanel } from './PropertyPanel';
import { BlockThumbnail } from './BlockThumbnail';

registerBuiltins();

type DropData =
  | { dropType: 'section'; index: number; position: 'before' | 'after' }
  | { dropType: 'add-zone'; index: number }
  | { dropType: 'node'; parentId: string };

/** 左侧组件面板里的可拖拽项：缩略图卡片。点击即添加，拖动即拖入 */
function PaletteItem({ def, onAdd }: { def: ComponentDefinition; onAdd: (type: string) => void }) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: `palette:${def.type}`,
    data: { source: 'palette', type: def.type },
  });
  return (
    <div
      ref={setNodeRef}
      {...listeners}
      {...attributes}
      className={`inspage-palette-item ${isDragging ? 'opacity-50' : ''}`}
      onClick={() => onAdd(def.type)}
    >
      <div className="inspage-palette-thumbwrap">
        <BlockThumbnail kind={def.thumbnail} />
      </div>
      <div className="inspage-palette-caption-block inspage-reusable-caption">
        <span className="inspage-reusable-name">{def.label}</span>
        {def.description ? (
          <span className="inspage-reusable-desc">{def.description}</span>
        ) : null}
      </div>
    </div>
  );
}

/**
 * 「动态组件」面板里的复用模板卡片：缩略图 + 名称 + 数据绑定角标。
 * 点击即实例化；拖动即拖入页面。模板本身不会被拖走（拖的是副本）。
 */
function ReusableItem({
  node,
  def,
  onAdd,
}: {
  node: ComponentNode;
  def: ComponentDefinition | undefined;
  onAdd: (id: string) => void;
}) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: `reusable:${node.id}`,
    data: { source: 'reusable', nodeId: node.id },
  });
  const bound = Boolean(node.dataConfig?.sourceId);
  return (
    <div
      ref={setNodeRef}
      {...listeners}
      {...attributes}
      className={`inspage-palette-item ${isDragging ? 'opacity-50' : ''}`}
      onClick={() => onAdd(node.id)}
    >
      <div className="inspage-palette-thumbwrap">
        <BlockThumbnail kind={def?.thumbnail} />
      </div>
      <div className="inspage-palette-caption-block inspage-reusable-caption">
        <span className="inspage-reusable-name">{node.reusableName || def?.label || node.type}</span>
        {node.reusableDescription ? (
          <span className="inspage-reusable-desc">{node.reusableDescription}</span>
        ) : null}
        {bound ? (
          <i className="bi bi-database-fill inspage-reusable-bound" title="已绑定数据" aria-label="已绑定数据" />
        ) : null}
      </div>
    </div>
  );
}

/** section 的拖动把手 */
function SectionDragHandle({ node }: { node: ComponentNode }) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: `section:${node.id}`,
    data: { source: 'section', id: node.id },
  });
  return (
    <IconButton
      icon="arrows-move"
      tip="拖动排序"
      variant="light"
      size="sm"
      buttonRef={setNodeRef}
      draggableProps={{ ...attributes, ...listeners }}
      className={`inspage-section-drag ${isDragging ? 'opacity-50' : ''}`}
    />
  );
}

/** 嵌套组件：轻量外框，仅用于选中与往内容器放置 */
function NodeWrapper({
  node,
  canDrop,
  selected,
  onSelect,
  children,
}: {
  node: ComponentNode;
  canDrop: boolean;
  selected: boolean;
  onSelect: (id: string) => void;
  children: React.ReactNode;
}) {
  const { setNodeRef, isOver } = useDroppable({
    id: `node:${node.id}`,
    disabled: !canDrop,
    data: { dropType: 'node', parentId: node.id } satisfies DropData,
  });
  return (
    <div
      ref={canDrop ? setNodeRef : undefined}
      className={`inspage-node ${selected ? 'is-selected' : ''} ${isOver ? 'is-over' : ''}`}
      onClick={(e) => {
        e.stopPropagation();
        onSelect(node.id);
      }}
    >
      {children}
    </div>
  );
}

/** 组件内容；嵌套子组件仍按纵向排列 */
function NodeContent({
  node,
  registry,
  ctx,
  selectedId,
  onSelect,
  onInlineChange,
  onUnbind,
  openSlotKey,
  setOpenSlotKey,
}: {
  node: ComponentNode;
  registry: ComponentRegistryLike;
  ctx: RenderContext;
  selectedId: string | undefined;
  onSelect: (id: string) => void;
  onInlineChange: (id: string, patch: {
    props?: Record<string, unknown>;
    removeProps?: string[];
    swapBindingKeys?: Array<[string, string]>;
  }) => void;
  onUnbind: (id: string, fieldKey: string) => void;
  openSlotKey?: string | null;
  setOpenSlotKey?: (update: string | null | ((prev: string | null) => string | null)) => void;
}): React.ReactNode {
  const def = registry.get(node.type);
  if (!def) return <div className="text-danger p-2">未知组件：{node.type}</div>;
  // 该节点的数据绑定注入值（{{field}} → 实际值），与全局 data 合并后插值；
  // 绑定数据优先，保证编辑态预览显示取到的最新值。
  const boundData = ctx.resolveBindingData?.(node);
  const pageData = { ...(ctx.pageData ?? {}), ...(boundData ?? {}) };
  const props = interpolateDeep(node.props, pageData);
  const style = interpolateDeep(node.style, pageData);
  const canHaveChildren = def.children === 'free';
  const children = (node.children ?? []).map((child) => (
    <NodeWrapper
      key={child.id}
      node={child}
      canDrop={def.children === 'free'}
      selected={selectedId === child.id}
      onSelect={onSelect}
    >
      <NodeContent
        node={child}
        registry={registry}
        ctx={ctx}
        selectedId={selectedId}
        onSelect={onSelect}
        onInlineChange={onInlineChange}
        onUnbind={onUnbind}
        openSlotKey={openSlotKey}
        setOpenSlotKey={setOpenSlotKey}
      />
    </NodeWrapper>
  ));

  // 组件全部字段（含内容字段）供内容浮层渲染字段控件
  const allFields = [
    ...def.propsSchema.groups.flatMap((g) => g.fields),
    ...(def.styleSchema?.groups.flatMap((g) => g.fields) ?? []),
  ];
  const selected = selectedId === node.id;
  const nodeCtx: RenderContext = {
    ...ctx,
    // 只有被选中的组件才进入编辑态；未选中一律不传 editor，组件按正式渲染输出即时预览。
    // 这层统一收口对所有内置组件与用户注入组件都生效，不必各组件自己判断。
    editor: selected ? {
      nodeId: node.id,
      selected: true,
      setField: (key, value) => onInlineChange(node.id, { props: { [key]: value } }),
      setFields: (patch, remove) => onInlineChange(node.id, { props: patch, removeProps: remove }),
      removeFields: (keys) => onInlineChange(node.id, { removeProps: keys }),
      swapFields: (a, b) => {
        const props: Record<string, unknown> = {};
        const swapBindingKeys: Array<[string, string]> = [];
        for (let i = 0; i < a.length; i += 1) {
          props[a[i]] = node.props?.[b[i]];
          props[b[i]] = node.props?.[a[i]];
          swapBindingKeys.push([a[i], b[i]]);
        }
        onInlineChange(node.id, { props, swapBindingKeys });
      },
      fields: allFields,
      openSlotKey,
      setOpenSlotKey,
      fieldBindings: node.dataConfig?.bindings
        ? Object.fromEntries(
            Object.entries(node.dataConfig.bindings).map(([k, b]) => [k, { field: b.field, sourceId: b.sourceId }]),
          )
        : undefined,
      onUnbindField: (fieldKey) => onUnbind(node.id, fieldKey),
    } : undefined,
  };
  return <>{def.render(props, style, children, nodeCtx)}</>;
}

/** 页面顶层的一块：真实语义标签，body 直接子级；内部一个可配置的 Bootstrap container */
function BodySection({
  node,
  index,
  selected,
  onSelect,
  onDelete,
  onClone,
  onOpenSettings,
  onInlineChange,
  onUnbind,
  registry,
  ctx,
  openSlotKey,
  setOpenSlotKey,
}: {
  node: ComponentNode;
  index: number;
  selected: boolean;
  onSelect: (id: string) => void;
  onDelete: (id: string) => void;
  onClone: (id: string) => void;
  onOpenSettings: (id: string) => void;
  onInlineChange: (id: string, patch: {
    props?: Record<string, unknown>;
    removeProps?: string[];
    swapBindingKeys?: Array<[string, string]>;
  }) => void;
  onUnbind: (id: string, fieldKey: string) => void;
  registry: ComponentRegistryLike;
  ctx: RenderContext;
  openSlotKey?: string | null;
  setOpenSlotKey?: (update: string | null | ((prev: string | null) => string | null)) => void;
}) {
  const def = registry.get(node.type);
  // 上/下两个半区分别命中，明确显示"放到组件上方还是下方"
  const { setNodeRef: setTopRef, isOver: isOverTop } = useDroppable({
    id: `section-drop-top:${node.id}`,
    data: { dropType: 'section', index, position: 'before' } satisfies DropData,
  });
  const { setNodeRef: setBottomRef, isOver: isOverBottom } = useDroppable({
    id: `section-drop-bottom:${node.id}`,
    data: { dropType: 'section', index, position: 'after' } satisfies DropData,
  });
  const Tag = (node.tag ?? 'section') as React.ElementType;
  // 背景填充目标：默认给内层 .container；选「区块」时给外层语义标签（.inspage-section）。
  // 颜色走 Bootstrap text-bg-*，背景图 / 间距走内联样式，二者始终落在同一层。
  const bgOnSection = node.style?.bgTarget === 'section';
  const bgClass = styleToBgClass(node.style);
  const bgStyle = styleToHostStyle(node.style);
  const className = `inspage-section ${selected ? 'is-selected' : ''} ${bgOnSection ? bgClass : ''}`.trim();
  const containerClass = `${node.containerMode ?? 'container'} ${bgOnSection ? '' : bgClass}`.trim();
  const inner = (
    <>
      <div ref={setTopRef} className={`inspage-drop-half inspage-drop-half-top ${isOverTop ? 'is-over' : ''}`} />
      <div ref={setBottomRef} className={`inspage-drop-half inspage-drop-half-bottom ${isOverBottom ? 'is-over' : ''}`} />
      <div
        className={`inspage-section-actions ${selected ? 'is-visible' : ''}`}
        onClick={(e) => e.stopPropagation()}
      >
        <SectionDragHandle node={node} />
        <IconButton icon="gear" variant="light" onClick={() => onOpenSettings(node.id)} />
        <IconButton icon="copy" variant="light" onClick={() => onClone(node.id)} />
        <IconButton icon="trash" variant="outline-danger" onClick={() => onDelete(node.id)} />
      </div>
      <div
        className={containerClass}
        style={bgOnSection ? undefined : bgStyle}
      >
        {def ? (
          <NodeContent
            node={node}
            registry={registry}
            ctx={ctx}
            selectedId={selected ? node.id : undefined}
            onSelect={onSelect}
            onInlineChange={onInlineChange}
            onUnbind={onUnbind}
            openSlotKey={openSlotKey}
            setOpenSlotKey={setOpenSlotKey}
          />
        ) : (
          <div className="text-danger p-2">未知组件：{node.type}</div>
        )}
      </div>
    </>
  );
  return React.createElement(
    Tag,
    {
      className,
      style: bgOnSection ? bgStyle : undefined,
      'data-node-id': node.id,
      onClick: () => onSelect(node.id),
    },
    inner,
  );
}

/** 页面上的添加区：带 ＋ 图标，始终在最后；空白页时它就是整页内容 */
function AddZone({ count, onClick }: { count: number; onClick: () => void }) {
  const { setNodeRef, isOver } = useDroppable({
    id: 'add-zone',
    data: { dropType: 'add-zone', index: count } satisfies DropData,
  });
  return (
    <div
      ref={setNodeRef}
      className={`inspage-add-zone ${isOver ? 'is-over' : ''}`}
      onClick={onClick}
    >
      <div className="inspage-add-zone-plus"><Icon name="plus" /></div>
    </div>
  );
}

/**
 * inspage 编辑器：
 * - 页面内容通过 portal 直接挂到 body，每个组件就是一个 <header>/<section>/<footer>，互为 body 子级
 * - 每个语义标签内部固定一个 Bootstrap .container，所见即所得
 * - 页面上唯一的内容入口是带 ＋ 的添加区；点它打开组件面板
 * - 组件面板与设置面板是可收起的 fixed aside；没有顶部 header、没有画布
 */
export function InspageBuilder({
  value,
  onChange,
  data,
  dataSources = [],
  fetchData,
  reusableComponents = [],
  onReusableComponentsChange,
  imageUpload,
  components = [],
  registry: registryProp = defaultRegistry,
}: InspageBuilderProps) {
  /**
   * 编辑期有效注册表：内置组件（defaultRegistry 已注册）为底，叠加用户从自己项目注入的扩展组件。
   * 同名 type 覆盖内置，便于定制替换；局部构造，不写回全局 defaultRegistry，避免污染其他实例。
   */
  const registry = useMemo(() => {
    if (!components.length) return registryProp;
    const merged = new ComponentRegistry();
    for (const def of registryProp.list()) merged.register(def);
    for (const def of components) merged.register(def);
    return merged;
  }, [registryProp, components]);

  const [selectedId, setSelectedId] = useState<string | undefined>();
  /** 拖动跟随的 ghost 是否显示（内容固定为图标，不显示会竖排的文字） */
  const [dragActive, setDragActive] = useState(false);
  const [showPalette, setShowPalette] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  /** 全局内容槽浮层：同一时刻最多一个，保证 Popover 互斥 */
  const [openSlotKey, setOpenSlotKey] = useState<string | null>(null);
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 5 } }));

  // 始终指向最新组件树。富文本 execCommand 会在同一事件循环内多次写回，
  // 若基于渲染闭包里的旧 value，后一次会覆盖前一次（表现为"设置后点别处就丢失"）。
  const treeRef = useRef(value);
  treeRef.current = value;
  /** 统一写回：基于最新树计算，并同步到 ref，保证连续写回不互相覆盖 */
  const commitTree = (next: ComponentNode[]) => {
    treeRef.current = next;
    onChange(next);
  };

  const selectedNode = selectedId ? findNode(value, selectedId) : undefined;
  const selectedDef = selectedNode ? registry.get(selectedNode.type) : undefined;

  // —— 数据绑定取数状态 ——
  const [fetched, setFetched] = useState<Record<string, FetchedData>>({});
  const [loadingSource, setLoadingSource] = useState<string | undefined>();
  const [fetchErrors, setFetchErrors] = useState<Record<string, string>>({});
  const fetchedRef = useRef(fetched);
  fetchedRef.current = fetched;

  /** 调用 host 的 fetchData 取数，并解析成字段列表；编辑态每次都取最新数据 */
  const doFetch = useCallback((sourceId: string, config?: ComponentDataConfig) => {
    if (!fetchData || !sourceId) return;
    setLoadingSource(sourceId);
    Promise.resolve()
      .then(() => fetchData(sourceId))
      .then((raw) => {
        const parsed = parseData(raw, config);
        setFetched((prev) => ({
          ...prev,
          [sourceId]: { sourceId, ...parsed },
        }));
        setFetchErrors((prev) => {
          const next = { ...prev };
          delete next[sourceId];
          return next;
        });
      })
      .catch((err: unknown) => {
        setFetchErrors((prev) => ({
          ...prev,
          [sourceId]: err instanceof Error ? err.message : '取数失败',
        }));
      })
      .finally(() => setLoadingSource(undefined));
  }, [fetchData]);

  // 选中组件的 sourceId 变化时自动取数（编辑态始终用最新数据）
  const watchedSourceId = selectedNode?.dataConfig?.sourceId;
  const watchedShape = selectedNode?.dataConfig?.shape;
  const watchedPath = selectedNode?.dataConfig?.path;
  useEffect(() => {
    if (watchedSourceId) doFetch(watchedSourceId, { shape: watchedShape, path: watchedPath });
  }, [watchedSourceId, watchedShape, watchedPath, doFetch]);

  // aside 打开时同步到 body，让直接挂在 body 下的页面内容整体缩放，始终看到编辑区全貌
  useEffect(() => {
    if (typeof document === 'undefined') return;
    const body = document.body;
    body.classList.toggle('inspage-aside-left-open', showPalette);
    body.classList.toggle('inspage-aside-right-open', showSettings);
    return () => {
      body.classList.remove('inspage-aside-left-open', 'inspage-aside-right-open');
    };
  }, [showPalette, showSettings]);

  const ctx: RenderContext = { mode: 'editor', pageData: data ?? {} };

  const closeSlot = () => setOpenSlotKey(null);

  const closePanels = () => {
    setShowPalette(false);
    setShowSettings(false);
  };

  // 点击编辑区之外（真正空白）时：取消所有选中、关闭浮层、收起面板——便于直接预览页面。
  // 排除项（点到这些不算空白）：aside 面板、组件本体（选中由 handleSelect 处理）、
  // 组件操作条（避免点设置/复制/删除时误关）、浮层内部、加号区（它自身负责打开组件面板）。
  useEffect(() => {
    if (typeof document === 'undefined') return;
    const onPointerDown = (e: PointerEvent) => {
      const target = e.target;
      if (!(target instanceof Element)) return;
      if (target.closest('.offcanvas')) return;
      if (target.closest('.inspage-section')) return;
      if (target.closest('.inspage-section-actions')) return;
      if (target.closest('.popover, .tooltip')) return;
      // 行内格式工具栏 portal 到 body，点它不算"点空白"，否则组件选中/面板会被关掉
      if (target.closest('.inspage-fmt-toolbar')) return;
      if (target.closest('.inspage-add-zone')) return;
      setSelectedId(undefined);
      closeSlot();
      closePanels();
    };
    document.addEventListener('pointerdown', onPointerDown, true);
    return () => document.removeEventListener('pointerdown', onPointerDown, true);
  }, []);

  const handleSelect = (id: string) => {
    setSelectedId(id);
    closePanels();
    closeSlot();
  };

  const handlePatch = (patch: {
    props?: Record<string, unknown>;
    style?: Record<string, unknown>;
    binding?: string;
    containerMode?: ContainerMode;
    dataConfig?: ComponentDataConfig;
    reusableDescription?: string;
  }) => {
    if (!selectedId) return;
    const tree = treeRef.current;
    const current = findNode(tree, selectedId);
    if (!current) return;
    const nodePatch: Parameters<typeof updateNode>[2] = {};
    if (patch.props) nodePatch.props = { ...(current.props ?? {}), ...patch.props };
    if (patch.style) nodePatch.style = { ...(current.style ?? {}), ...patch.style };
    if (patch.binding !== undefined) nodePatch.binding = patch.binding;
    if (patch.containerMode !== undefined) nodePatch.containerMode = patch.containerMode;
    if (patch.dataConfig !== undefined) {
      nodePatch.dataConfig = { ...(current.dataConfig ?? {}), ...patch.dataConfig };
    }
    if (patch.reusableDescription !== undefined) {
      nodePatch.reusableDescription = patch.reusableDescription;
      // 已是模板时把描述同步到站点模板，让「动态组件」卡片立刻显示
      if (reusableComponents.some((t) => t.id === selectedId)) {
        onReusableComponentsChange?.(
          reusableComponents.map((t) =>
            t.id === selectedId ? { ...t, reusableDescription: patch.reusableDescription } : t,
          ),
        );
      }
    }
    commitTree(updateNode(tree, selectedId, nodePatch));
  };

  /** 写入一个字段绑定：props 写 {{field}} 占位符，dataConfig 记绑定元信息 */
  const applyBinding = (id: string, targetField: string, binding: FieldBinding | null) => {
    const tree = treeRef.current;
    const node = findNode(tree, id);
    if (!node) return;
    const bindings = { ...(node.dataConfig?.bindings ?? {}) };
    const props = { ...(node.props ?? {}) };
    if (binding) {
      bindings[targetField] = binding;
      props[targetField] = `{{${binding.field}}}`;
    } else {
      delete bindings[targetField];
      // 解绑：清空占位符，恢复组件默认（由 schema default 决定显示）
      const def = registry.get(node.type);
      const schemaField = def?.propsSchema.groups.flatMap((g) => g.fields).find((f) => f.key === targetField);
      props[targetField] = schemaField?.default ?? '';
    }
    commitTree(updateNode(tree, id, {
      props,
      dataConfig: { ...(node.dataConfig ?? {}), bindings },
    }));
  };

  const handleUnbind = (id: string, fieldKey: string) => applyBinding(id, fieldKey, null);

  const handleInlineChange = (
    id: string,
    patch: {
      props?: Record<string, unknown>;
      removeProps?: string[];
      swapBindingKeys?: Array<[string, string]>;
    },
  ) => {
    const tree = treeRef.current;
    const node = findNode(tree, id);
    if (!node) return;
    const props = { ...(node.props ?? {}), ...(patch.props ?? {}) };
    for (const key of patch.removeProps ?? []) delete props[key];
    const nodePatch: Parameters<typeof updateNode>[2] = { props };
    if (patch.swapBindingKeys?.length) {
      const bindings = { ...(node.dataConfig?.bindings ?? {}) };
      for (const [x, y] of patch.swapBindingKeys) {
        const bx = bindings[x];
        const by = bindings[y];
        if (bx) bindings[y] = bx; else delete bindings[y];
        if (by) bindings[x] = by; else delete bindings[x];
      }
      nodePatch.dataConfig = { ...(node.dataConfig ?? {}), bindings };
    }
    commitTree(updateNode(tree, id, nodePatch));
  };

  const handleAdd = (type: string, parentId?: string, index?: number) => {
    const node = createNode(type);
    commitTree(insertNodeAt(treeRef.current, node, parentId, index));
    setSelectedId(node.id);
    closePanels();
    closeSlot();
  };

  const handleDelete = (id: string) => {
    commitTree(removeNode(treeRef.current, id));
    if (selectedId === id) setSelectedId(undefined);
    closeSlot();
  };

  const handleClone = (id: string) => {
    const tree = treeRef.current;
    const index = tree.findIndex((n) => n.id === id);
    if (index < 0) return;
    const copied = cloneNode(tree[index]);
    commitTree(insertNodeAt(tree, copied, undefined, index + 1));
    setSelectedId(copied.id);
    closeSlot();
  };

  /**
   * 把当前页面组件存为 / 移出「全站复用组件」。
   * 模板是站点级资源：编辑器只把深拷贝交给 host 持久化，不改当前页面树。
   * 模板 id 保留来源组件 id，用于判断该组件是否已存为模板。
   */
  const handleToggleReusable = (id: string) => {
    const node = findNode(treeRef.current, id);
    if (!node) return;
    const exists = reusableComponents.some((t) => t.id === id);
    const next = exists
      ? reusableComponents.filter((t) => t.id !== id)
      : [...reusableComponents, { ...(JSON.parse(JSON.stringify(node)) as ComponentNode), id }];
    onReusableComponentsChange?.(next);
  };

  /** 从 host 注入的全站模板实例化一个节点并插入页面；parentId / index 决定插入位置 */
  const handleAddReusable = (templateId: string, parentId?: string, index?: number) => {
    const template = reusableComponents.find((t) => t.id === templateId);
    if (!template) return;
    const instance = instantiateTemplate(template);
    commitTree(insertNodeAt(treeRef.current, instance, parentId, index));
    setSelectedId(instance.id);
    closePanels();
    closeSlot();
  };

  const handleOpenSettings = (id: string) => {
    setSelectedId(id);
    setShowSettings(true);
    closeSlot();
  };

  const handleDragStart = (_e: DragStartEvent) => {
    setDragActive(true);
  };

  const handleDragEnd = (e: DragEndEvent) => {
    setDragActive(false);
    const activeData = e.active.data.current;
    const overData = e.over?.data.current as (DropData | { dropType: 'field'; nodeId: string; field: string } | { dropType: 'slot'; nodeId?: string; fields: string[] }) | undefined;
    if (!overData) return;
    const tree = treeRef.current;

    // 数据字段拖到组件字段 / 内容槽 → 建立绑定（按类型匹配目标字段）
    if (activeData?.source === 'data-field') {
      const sourceId = String(activeData.sourceId);
      const field = String(activeData.field);
      const kind = activeData.kind as DataFieldKind;
      let nodeId: string | undefined;
      let targetField: string | undefined;

      if (overData.dropType === 'field') {
        nodeId = overData.nodeId;
        targetField = overData.field;
        // 类型不匹配：尝试在该字段所属组件里找同类可绑定目标
        const node = nodeId ? findNode(tree, nodeId) : undefined;
        const def = node ? registry.get(node.type) : undefined;
        const targets = getBindTargets(def);
        const target = targets.find((t) => t.field === targetField);
        if (!target || !target.accept.includes(kind) || node?.dataConfig?.sourceId !== sourceId) {
          const alt = targets.find((t) => t.accept.includes(kind) && node?.dataConfig?.sourceId === sourceId);
          if (alt) targetField = alt.field;
          else return;
        }
      } else if (overData.dropType === 'slot') {
        nodeId = overData.nodeId;
        const node = nodeId ? findNode(tree, nodeId) : undefined;
        const def = node ? registry.get(node.type) : undefined;
        const targets = getBindTargets(def).filter((t) => overData.fields.includes(t.field));
        const match = targets.find((t) => t.accept.includes(kind) && node?.dataConfig?.sourceId === sourceId);
        if (!match) return;
        targetField = match.field;
      } else {
        return;
      }
      if (nodeId && targetField) {
        applyBinding(nodeId, targetField, {
          sourceId,
          field,
          kind,
          itemIndex: 0,
        });
      }
      return;
    }

    // 复用模板拖入：与标准组件同样按放置目标决定位置，但来源是模板实例化
    if (activeData?.source === 'reusable') {
      const templateId = String(activeData.nodeId);
      if (overData.dropType === 'section') {
        handleAddReusable(templateId, undefined, overData.position === 'after' ? overData.index + 1 : overData.index);
      } else if (overData.dropType === 'node') {
        handleAddReusable(templateId, overData.parentId);
      } else {
        handleAddReusable(templateId, undefined, tree.length);
      }
      return;
    }

    if (activeData?.source === 'section') {
      const id = String(activeData.id);
      const from = tree.findIndex((n) => n.id === id);
      if (from < 0) return;
      let target;
      if (overData.dropType === 'section') {
        // before → 插到该组件原位；after → 插到其后
        target = overData.position === 'after' ? overData.index + 1 : overData.index;
      } else if (overData.dropType === 'add-zone') {
        target = overData.index;
      } else {
        target = tree.length;
      }
      if (from < target) target -= 1;
      if (target === from || target < 0) return;
      const node = tree[from];
      const without = removeNode(tree, id);
      commitTree(insertNodeAt(without, node, undefined, target));
      setSelectedId(id);
      return;
    }

    if (activeData?.source !== 'palette') return;
    const type = String(activeData.type);
    if (overData.dropType === 'section') {
      handleAdd(type, undefined, overData.position === 'after' ? overData.index + 1 : overData.index);
    }
    else if (overData.dropType === 'node') handleAdd(type, overData.parentId);
    else handleAdd(type, undefined, tree.length);
  };

  // —— 数据绑定 API（供面板与组件字段使用）——
  const patchConfig = (patch: Partial<ComponentDataConfig>) => handlePatch({ dataConfig: patch });
  const currentBindings = selectedNode?.dataConfig?.bindings;
  const bindingApi: DataBindingApi = {
    sources: dataSources,
    fetched,
    loading: loadingSource,
    errors: fetchErrors,
    fetchSource: (sid) => doFetch(sid, selectedNode?.dataConfig),
    config: selectedNode?.dataConfig,
    patchConfig,
    targets: getBindTargets(selectedDef),
    bindField: (targetField, binding) => {
      if (selectedId) applyBinding(selectedId, targetField, binding);
    },
    bindingOf: (targetField) => currentBindings?.[targetField],
    enabled: Boolean(selectedNode?.dataConfig?.sourceId),
  };

  /** 编辑态：按节点绑定的数据源取注入值，合并进该节点的 pageData */
  const resolveBindingData = (node: ComponentNode): Record<string, unknown> | undefined => {
    const sourceId = node.dataConfig?.sourceId;
    if (!sourceId) return undefined;
    const data = fetchedRef.current[sourceId];
    if (!data) return undefined;
    return pageDataForBindings(data.rows, node.dataConfig?.bindings);
  };
  const editorCtx: RenderContext = { ...ctx, resolveBindingData };

  const defs = registry.list();
  // 标准组件按 category 分组展示；footer 只是标准组件里的一个分组，不再单独占一个标签页
  const categoryOrder: Array<{ key: ComponentDefinition['category']; label: string }> = [
    { key: 'layout', label: '布局' },
    { key: 'content', label: '内容' },
    { key: 'data', label: '数据' },
    { key: 'footer', label: '页脚' },
  ];
  const groupedDefs = categoryOrder
    .map(({ key, label }) => ({ key, label, defs: defs.filter((def) => def.category === key) }))
    .filter((group) => group.defs.length > 0);
  // 动态组件面板：内容完全来自 host 注入的全站模板，与当前页面树无关
  const reusableNodes = reusableComponents;

  const editorChrome = (
    <>
      {/* Bootstrap 官方 offcanvas 结构：offcanvas / offcanvas-header / offcanvas-title / offcanvas-body / btn-close */}
      <aside
        className={`offcanvas offcanvas-start ${showPalette ? 'show' : ''}`}
        style={{ width: 280 }}
        tabIndex={-1}
        aria-hidden={!showPalette}
      >
        <div className="offcanvas-header">
          <h5 className="offcanvas-title mb-0">组件</h5>
          <button
            type="button"
            className="btn-close"
            aria-label="关闭"
            onClick={() => setShowPalette(false)}
          />
        </div>
        <div className="offcanvas-body p-2 inspage-aside-body">
          <Tabs defaultActiveKey="standard" id="inspage-palette-tabs" className="inspage-palette-tabs mb-2">
            <Tab eventKey="standard" title="标准组件">
              {groupedDefs.map((group) => (
                <section key={group.key} className="inspage-palette-group">
                  <h6 className="inspage-palette-group-title">{group.label}</h6>
                  <div className="inspage-palette-grid">
                    {group.defs.map((def) => (
                      <PaletteItem key={def.type} def={def} onAdd={(type) => handleAdd(type)} />
                    ))}
                  </div>
                </section>
              ))}
            </Tab>
            <Tab eventKey="reusable" title={`动态组件${reusableNodes.length ? ` (${reusableNodes.length})` : ''}`}>
              {reusableNodes.length ? (
                <div className="inspage-palette-grid">
                  {reusableNodes.map((node) => (
                    <ReusableItem
                      key={node.id}
                      node={node}
                      def={registry.get(node.type)}
                      onAdd={(id) => handleAddReusable(id)}
                    />
                  ))}
                </div>
              ) : (
                <div className="inspage-palette-empty">
                  全站复用组件由程序主体配置。选中页面上的组件，在设置面板打开「存为全站复用组件」开关，即可反复拖用。
                </div>
              )}
            </Tab>
          </Tabs>
        </div>
      </aside>

      <aside
        className={`offcanvas offcanvas-end ${showSettings ? 'show' : ''}`}
        data-bs-theme="dark"
        style={{ width: 320 }}
        tabIndex={-1}
        aria-hidden={!showSettings}
      >
        <div className="offcanvas-header">
          <h5 className="offcanvas-title mb-0">设置</h5>
          <button
            type="button"
            className="btn-close"
            aria-label="关闭"
            onClick={() => setShowSettings(false)}
          />
        </div>
        <div className="offcanvas-body p-3 inspage-aside-body">
          <PropertyPanel
            node={selectedNode}
            definition={selectedDef}
            onChange={handlePatch}
            isReusable={selectedNode ? reusableComponents.some((t) => t.id === selectedNode.id) : false}
            onToggleReusable={handleToggleReusable}
            reusableDescription={
              reusableComponents.find((t) => t.id === selectedNode?.id)?.reusableDescription
              ?? selectedNode?.reusableDescription
            }
          />
        </div>
      </aside>
    </>
  );

  const page = (
    <>
      {value.map((node, index) => (
        <BodySection
          key={node.id}
          node={node}
          index={index}
          selected={selectedId === node.id}
          onSelect={handleSelect}
          onDelete={handleDelete}
          onClone={handleClone}
          onOpenSettings={handleOpenSettings}
          onInlineChange={handleInlineChange}
          onUnbind={handleUnbind}
          registry={registry}
          ctx={editorCtx}
          openSlotKey={openSlotKey}
          setOpenSlotKey={setOpenSlotKey}
        />
      ))}
      <AddZone count={value.length} onClick={() => { setShowPalette(true); closeSlot(); }} />
      {editorChrome}
    </>
  );

  const content = (
    <DataBindingProvider value={bindingApi}>
      <ImageUploadProvider value={imageUpload}>
      <IconPickerProvider>
        <DndContext
          sensors={sensors}
          onDragStart={handleDragStart}
          onDragEnd={handleDragEnd}
          onDragCancel={() => setDragActive(false)}
        >
          {typeof document !== 'undefined'
            ? createPortal(page, document.body)
            : <div className="inspage-ssr">{page}</div>}
          <DragOverlay>
            {dragActive ? (
              <div className="inspage-drag-ghost" aria-label="拖动中">
                <Icon name="arrows-move" />
              </div>
            ) : null}
          </DragOverlay>
          <InlineFormatToolbar />
        </DndContext>
      </IconPickerProvider>
      </ImageUploadProvider>
    </DataBindingProvider>
  );

  return content;
}
