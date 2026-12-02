import type { ComponentDataConfig, ComponentNode } from '../types';
import { makeId } from '../core/factory';
import { defaultRegistry } from '../registry';

/** 新建节点（按组件定义的默认 props/style） */
export function createNode(type: string): ComponentNode {
  const def = defaultRegistry.get(type);
  return {
    id: makeId(type.toLowerCase()),
    type,
    tag: def?.tag ?? 'section',
    containerMode: 'container',
    props: { ...(def?.defaultProps ?? {}) },
    style: { ...(def?.defaultStyle ?? {}) },
    ...(def?.children === 'free' ? { children: [] } : {}),
  };
}

/** 复制节点（含后代），并生成全新 id；用于“复制这一段” */
export function cloneNode(node: ComponentNode): ComponentNode {
  return {
    ...node,
    id: makeId(node.type.toLowerCase()),
    props: JSON.parse(JSON.stringify(node.props ?? {})),
    style: JSON.parse(JSON.stringify(node.style ?? {})),
    // dataConfig 含嵌套 bindings，必须深拷贝，否则副本与原节点共享绑定引用
    ...(node.dataConfig ? { dataConfig: JSON.parse(JSON.stringify(node.dataConfig)) } : {}),
    ...(node.children ? { children: node.children.map(cloneNode) } : {}),
  };
}

/**
 * @deprecated 复用组件已改为站点级资源，由 InspageBuilder 的 reusableComponents 参数注入。
 * 本函数仅为兼容旧 JSON 中残留的 reusable 标记而保留，编辑器不再调用。
 * 递归收集树里所有标记为复用的组件，保持树中的先后顺序。
 */
export function collectReusable(nodes: ComponentNode[]): ComponentNode[] {
  const out: ComponentNode[] = [];
  const walk = (list: ComponentNode[]) => {
    for (const n of list) {
      if (n.reusable) out.push(n);
      if (n.children?.length) walk(n.children);
    }
  };
  walk(nodes);
  return out;
}

/**
 * 从全站复用模板实例化一个节点：深拷贝全部内容（含数据绑定配置），生成新 id，
 * 并清除遗留的复用标记——实例是页面上的普通使用节点，不是模板本身。
 */
export function instantiateTemplate(node: ComponentNode): ComponentNode {
  const copy = cloneNode(node);
  // 递归清除自身与后代的复用标记，避免嵌套模板实例化后面板里冒出重复模板
  const clear = (n: ComponentNode) => {
    delete n.reusable;
    delete n.reusableName;
    n.children?.forEach(clear);
  };
  clear(copy);
  return copy;
}

/** 按 id 查找节点 */
export function findNode(nodes: ComponentNode[], id: string): ComponentNode | undefined {
  for (const n of nodes) {
    if (n.id === id) return n;
    if (n.children?.length) {
      const found = findNode(n.children, id);
      if (found) return found;
    }
  }
  return undefined;
}

/** 不可变更新：按 id 修改节点（patch props/style） */
export function updateNode(
  nodes: ComponentNode[],
  id: string,
  patch: Partial<Pick<ComponentNode, 'props' | 'style' | 'editable' | 'editMode' | 'binding' | 'tag' | 'containerMode' | 'dataConfig' | 'reusable' | 'reusableName' | 'reusableDescription'>>,
): ComponentNode[] {
  return nodes.map((n) => {
    if (n.id === id) return { ...n, ...patch } as ComponentNode;
    if (n.children?.length) return { ...n, children: updateNode(n.children, id, patch) };
    return n;
  });
}

/** 不可变删除节点 */
export function removeNode(nodes: ComponentNode[], id: string): ComponentNode[] {
  return nodes
    .filter((n) => n.id !== id)
    .map((n) => (n.children?.length ? { ...n, children: removeNode(n.children, id) } : n));
}

/** 不可变插入节点：追加到 roots 或指定父节点 children 末尾 */
export function insertNode(nodes: ComponentNode[], node: ComponentNode, parentId?: string): ComponentNode[] {
  if (!parentId) return [...nodes, node];
  return nodes.map((n) => {
    if (n.id === parentId) return { ...n, children: [...(n.children ?? []), node] };
    if (n.children?.length) return { ...n, children: insertNode(n.children, node, parentId) };
    return n;
  });
}

/** 不可变插入节点到指定位置：用于“插入到这一段之前”的纵向页面编辑 */
export function insertNodeAt(
  nodes: ComponentNode[],
  node: ComponentNode,
  parentId?: string,
  index?: number,
): ComponentNode[] {
  if (!parentId) {
    const next = [...nodes];
    const at = typeof index === 'number' ? Math.max(0, Math.min(index, next.length)) : next.length;
    next.splice(at, 0, node);
    return next;
  }
  return nodes.map((n) => {
    if (n.id === parentId) {
      const children = [...(n.children ?? [])];
      const at = typeof index === 'number' ? Math.max(0, Math.min(index, children.length)) : children.length;
      children.splice(at, 0, node);
      return { ...n, children };
    }
    if (n.children?.length) return { ...n, children: insertNodeAt(n.children, node, parentId, index) };
    return n;
  });
}

/** 移动节点：把 dragId 移到 targetParentId 内（简化：追加到末尾） */
export function moveNode(nodes: ComponentNode[], dragId: string, targetParentId?: string): ComponentNode[] {
  const found = findNode(nodes, dragId);
  if (!found) return nodes;
  // 不允许把节点移入自己或自己的后代（避免产生环）
  if (targetParentId && isDescendant(found, targetParentId)) return nodes;
  const without = removeNode(nodes, dragId);
  return insertNode(without, found, targetParentId);
}

function isDescendant(node: ComponentNode, id: string): boolean {
  for (const c of node.children ?? []) {
    if (c.id === id) return true;
    if (isDescendant(c, id)) return true;
  }
  return false;
}

/** 统计节点数 */
export function countNodes(nodes: ComponentNode[]): number {
  return nodes.reduce((sum, n) => sum + 1 + countNodes(n.children ?? []), 0);
}
