import type { ComponentDefinition, FieldSchema, FieldGroupSchema, PropsSchema } from '../types';

/** 快捷构造 schema（减少样板代码） */
export function schema(groups: FieldGroupSchema[]): PropsSchema {
  return { groups };
}

export function group(title: string, fields: FieldSchema[]): FieldGroupSchema {
  return { title, fields };
}

/**
 * 字段构造器：根据参数自动推断字段类型
 * - field(key, label, options数组, default) → select
 * - field(key, label, boolean) → boolean
 * - field(key, label, number, extra?) → number
 * - field(key, label, string) → text（含空串）
 */
export function field(
  key: string,
  label: string,
  arg3?: unknown,
  arg4?: unknown,
): FieldSchema {
  // 数组 → select
  if (Array.isArray(arg3)) {
    return { key, label, type: 'select', options: arg3 as FieldSchema['options'], default: arg4 as never };
  }
  // boolean → boolean
  if (typeof arg3 === 'boolean') {
    return { key, label, type: 'boolean', default: arg3 };
  }
  // number → number（arg4 可作为 min/max/step 等 extra）
  if (typeof arg3 === 'number') {
    const extra = (arg4 && typeof arg4 === 'object' ? arg4 : {}) as Partial<FieldSchema>;
    return { key, label, type: 'number', default: arg3, ...extra };
  }
  // string / undefined → text
  return { key, label, type: 'text', default: (arg3 as string) ?? '' };
}

/** 标记为内容字段：不进右侧面板，由内容槽浮层 / 就地输入编辑 */
export function content<T extends FieldSchema>(f: T): T {
  return { ...f, scope: 'content' };
}

/** 需要显式指定类型的字段构造器（textarea / color / image / swatch 等） */
export const typedField = {
  textarea: (key: string, label: string, defaultVal = ''): FieldSchema =>
    ({ key, label, type: 'textarea', default: defaultVal }),
  color: (key: string, label: string, defaultVal = ''): FieldSchema =>
    ({ key, label, type: 'color', default: defaultVal }),
  image: (key: string, label: string, defaultVal = ''): FieldSchema =>
    ({ key, label, type: 'image', default: defaultVal }),
  swatch: (
    key: string,
    label: string,
    options: NonNullable<FieldSchema['options']>,
    defaultVal: string | number = '',
  ): FieldSchema => ({ key, label, type: 'swatch', options, default: defaultVal }),
  /** Bootstrap 图标选择：值为图标名，空串表示无图标 */
  icon: (key: string, label: string, defaultVal = ''): FieldSchema =>
    ({ key, label, type: 'icon', default: defaultVal }),
  /**
   * 导航菜单组数组：值为 MenuGroup[]，每组一个标题 + 若干 {text,href} 链接。
   * 设置面板用图标按钮增删组/链接，组件渲染时每组显示标题 + 纵向链接列表。
   */
  menuGroups: (key: string, label: string, defaultVal: Array<{
    title: string;
    links: Array<{ text: string; href: string }>;
  }> = []): FieldSchema => ({ key, label, type: 'menu-groups', default: defaultVal as never }),
  /** Bootstrap 按钮样式选择：值为 variant（primary / outline-secondary / link…），选中后渲染为 btn CSS 类 */
  buttonStyle: (
    key: string,
    label: string,
    options: NonNullable<FieldSchema['options']>,
    defaultVal = 'primary',
  ): FieldSchema => ({ key, label, type: 'button-style', options, default: defaultVal }),
};

/** 从 schema 里抽取默认值 */
export function defaultsFrom(s: PropsSchema | undefined): Record<string, unknown> {
  const result: Record<string, unknown> = {};
  if (!s) return result;
  for (const g of s.groups) {
    for (const f of g.fields) {
      if (f.default !== undefined) result[f.key] = f.default;
    }
  }
  return result;
}

/** 生成一个组件定义（填默认值，减少重复） */
export function defineComponent(
  def: Omit<ComponentDefinition, 'defaultProps' | 'defaultStyle'> &
    Partial<Pick<ComponentDefinition, 'defaultProps' | 'defaultStyle'>>,
): ComponentDefinition {
  return {
    ...def,
    defaultProps: def.defaultProps ?? defaultsFrom(def.propsSchema),
    defaultStyle: def.defaultStyle ?? defaultsFrom(def.styleSchema),
  };
}

let idCounter = 0;
/** 生成节点 id */
export function makeId(prefix = 'node'): string {
  idCounter += 1;
  return `${prefix}-${Date.now().toString(36)}-${idCounter.toString(36)}`;
}
