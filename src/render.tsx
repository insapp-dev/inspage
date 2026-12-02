import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { ComponentNode, ComponentRegistryLike, RenderContext, ComponentTreeJSON } from './types';
import { defaultRegistry } from './registry';
import { registerBuiltins } from './components';
import { styleToBgClass, styleToHostStyle } from './core/styleUtils';

registerBuiltins();

/** 把 binding 占位符 {{key}} 替换为页面数据（三种数据来源之：数据绑定） */
export function interpolate(value: unknown, pageData: Record<string, unknown> = {}): unknown {
  if (typeof value !== 'string') return value;
  return value.replace(/\{\{\s*([\w.]+)\s*\}\}/g, (_m, key: string) => {
    const v = pageData[key];
    return v === undefined || v === null ? `{{${key}}}` : String(v);
  });
}

export function interpolateDeep(obj: Record<string, unknown>, pageData: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(obj)) {
    if (typeof v === 'string') out[k] = interpolate(v, pageData);
    else if (Array.isArray(v)) out[k] = v.map((x) => (typeof x === 'string' ? interpolate(x, pageData) : x));
    else out[k] = v;
  }
  return out;
}

/** 递归渲染单个节点为 React 节点 */
export function renderNode(
  node: ComponentNode,
  ctx: RenderContext,
  registry: ComponentRegistryLike = defaultRegistry,
): React.ReactNode {
  const def = registry.get(node.type);
  if (!def) {
    return (
      <div key={node.id} className="inspage-missing p-2 border border-danger text-danger">
        未知组件：{node.type}
      </div>
    );
  }
  const pageData = ctx.pageData ?? {};
  const props = interpolateDeep(node.props, pageData);
  const style = interpolateDeep(node.style, pageData);
  const children = (node.children ?? []).map((child) => renderNode(child, ctx, registry));
  const rendered = def.render(props, style, children, ctx);
  return React.isValidElement(rendered) ? React.cloneElement(rendered as React.ReactElement, { key: node.id }) : rendered;
}

/** 渲染整棵树为 React 节点（仅渲染组件本身，不包裹语义标签） */
export function renderTree(
  tree: ComponentNode[],
  ctx: RenderContext,
  registry: ComponentRegistryLike = defaultRegistry,
): React.ReactNode {
  return tree.map((node) => renderNode(node, ctx, registry));
}

/**
 * 按页面结构渲染：每个顶层节点用其语义标签（header/section/footer）包裹，
 * 内部固定一个 Bootstrap container。与编辑器的所见即所得保持一致。
 */
export function renderPage(
  tree: ComponentNode[],
  ctx: RenderContext,
  registry: ComponentRegistryLike = defaultRegistry,
): React.ReactNode {
  return tree.map((node) => {
    const Tag = (node.tag ?? 'section') as React.ElementType;
    return React.createElement(
      Tag,
      { key: node.id },
      React.createElement(
        'div',
        {
          className: `${node.containerMode ?? 'container'} ${styleToBgClass(node.style)}`.trim(),
          style: styleToHostStyle(node.style),
        },
        renderNode(node, ctx, registry),
      ),
    );
  });
}

/** HTML 渲染（预览能力，非发布产物）：按页面语义结构输出静态 HTML 字符串 */
export function render(tree: ComponentNode[], ctx: RenderContext = { mode: 'editor' }): string {
  return renderToStaticMarkup(<>{renderPage(tree, ctx)}</>);
}

/** 核心输出：结构化组件树 JSON（交服务端存储/渲染/发布） */
export function exportJSON(
  tree: ComponentNode[],
  data: Record<string, unknown> = {},
  /** @deprecated 兼容旧调用，字段不再参与输出；编辑器不再区分 layout / page */
  _legacyMode?: 'layout' | 'page',
): ComponentTreeJSON {
  void _legacyMode;
  const collectTypes = (nodes: ComponentNode[], acc: Set<string>): void => {
    for (const n of nodes) {
      acc.add(n.type);
      if (n.children?.length) collectTypes(n.children, acc);
    }
  };
  const types = new Set<string>();
  collectTypes(tree, types);
  return {
    version: '1.0',
    tree,
    data,
    componentTypes: Array.from(types),
    exportedAt: new Date().toISOString(),
  };
}
