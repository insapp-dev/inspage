import type { ComponentDefinition, ComponentRegistryLike } from './types';

/**
 * 组件注册表 —— 内置组件与用户自定义组件走同一套协议（技术方案 5.2）
 * 用户可 registerComponent 自定义组件，与内置组件一视同仁。
 */
export class ComponentRegistry implements ComponentRegistryLike {
  private definitions = new Map<string, ComponentDefinition>();

  /** 注册组件（同 type 覆盖，便于用户定制替换内置组件） */
  register(definition: ComponentDefinition): void {
    if (!definition.type) throw new Error('[inspage] ComponentDefinition.type 不能为空');
    if (!definition.render) throw new Error(`[inspage] 组件 ${definition.type} 缺少 render 函数`);
    this.definitions.set(definition.type, definition);
  }

  get(type: string): ComponentDefinition | undefined {
    return this.definitions.get(type);
  }

  has(type: string): boolean {
    return this.definitions.has(type);
  }

  list(): ComponentDefinition[] {
    return Array.from(this.definitions.values());
  }

  listByCategory(category: ComponentDefinition['category']): ComponentDefinition[] {
    return this.list().filter((d) => d.category === category);
  }

  /** 移除组件 */
  unregister(type: string): void {
    this.definitions.delete(type);
  }

  /** 清空注册表 */
  clear(): void {
    this.definitions.clear();
  }
}

/** 全局默认注册表（内置组件预置其中） */
export const defaultRegistry = new ComponentRegistry();

/** 注册组件到全局注册表 —— 用户自定义组件的入口 */
export function registerComponent(definition: ComponentDefinition): void {
  defaultRegistry.register(definition);
}

/**
 * 合成一个独立注册表：以 base（默认全局内置注册表）为底，叠加用户扩展组件，同名 type 覆盖。
 * 用于程序主体正式渲染时——把传给编辑器 components 参数的同一批定义传进来，
 * 再把这个注册表传给 renderPage / renderTree 的 registry 参数，即可保证编辑与渲染用同一套组件。
 * 不会写回全局注册表。
 */
export function createRegistry(
  components: ComponentDefinition[] = [],
  base: ComponentRegistryLike = defaultRegistry,
): ComponentRegistry {
  const merged = new ComponentRegistry();
  for (const def of base.list()) merged.register(def);
  for (const def of components) merged.register(def);
  return merged;
}
