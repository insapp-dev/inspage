/**
 * 数据绑定取值工具 —— 把 host 的 fetchData 结果解析成「可绑定字段列表」与「注入值」。
 *
 * 职责边界：只做数据形状识别、字段枚举与取值，不发起请求、不筛选/排序（归程序主体）。
 * 关键点：字段绑定是「字段级」的——列表里每条数据项的同名字段共享同一份绑定，
 * 编辑时拖到任意一项的字段即设置这份共享绑定，其它项自动生效（后端按同一份绑定逐项填充）。
 */

import type {
  BindTarget,
  ComponentDataConfig,
  ComponentDefinition,
  DataFieldInfo,
  DataFieldKind,
  DataShape,
  FieldBinding,
  FieldSchema,
} from '../types';

/** 按点路径取值，如 data.items；空路径返回原值 */
export function getByPath(obj: unknown, path: string): unknown {
  if (!path) return obj;
  let cur: unknown = obj;
  for (const seg of path.split('.').filter(Boolean)) {
    if (cur === null || cur === undefined || typeof cur !== 'object') return undefined;
    cur = (cur as Record<string, unknown>)[seg];
  }
  return cur;
}

/** 把取值结果规范为数据行数组；同时回报识别出的形态 */
export function resolveRows(
  raw: unknown,
  shape: DataShape = 'auto',
  path = '',
): { rows: Record<string, unknown>[]; detected: 'object' | 'array' } {
  const body = getByPath(raw, path);
  const objectify = (v: unknown): Record<string, unknown> =>
    v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, unknown>) : {};

  let detected: 'object' | 'array';
  let source: unknown = body;
  if (shape === 'object') detected = 'object';
  else if (shape === 'array') detected = 'array';
  else detected = Array.isArray(body) ? 'array' : 'object';

  if (detected === 'array') {
    const arr = Array.isArray(source) ? source : [source];
    return { rows: arr.map(objectify), detected };
  }
  // object：单条；若 getByPath 落空（undefined）则视为空对象，不误判成列表
  return { rows: body === undefined ? [] : [objectify(source)], detected };
}

/** 依据字段名与样例值推断字段类型 */
export function inferFieldKind(key: string, sample: unknown): DataFieldKind {
  const k = key.toLowerCase();
  if (/url|href|link|website|homepage|permalink/.test(k)) return 'link';
  if (/img|image|cover|thumb|photo|avatar|picture|logo|banner|src/.test(k)) return 'image';
  if (/html|content|body|description|detail|article/.test(k)) return 'html';
  if (typeof sample === 'number' || /count|num|price|age|score|total|id$/.test(k)) return 'number';
  if (typeof sample === 'boolean') return 'boolean';
  return 'text';
}

/** 从数据行里枚举可绑定字段（合并所有行的 key，样例取首条有效值） */
export function collectFields(rows: Record<string, unknown>[]): DataFieldInfo[] {
  const keys: string[] = [];
  const seen = new Set<string>();
  for (const row of rows) {
    for (const key of Object.keys(row)) {
      if (!seen.has(key)) { seen.add(key); keys.push(key); }
    }
  }
  return keys.map((key) => {
    let sample: unknown;
    for (const row of rows) {
      if (row[key] !== undefined && row[key] !== null) { sample = row[key]; break; }
    }
    return { key, label: key, kind: inferFieldKind(key, sample), sample };
  });
}

/** 取数结果 → 面板用的解析视图 */
export function parseData(
  raw: unknown,
  config: Pick<ComponentDataConfig, 'shape' | 'path'> = {},
): {
  rows: Record<string, unknown>[];
  detected: 'object' | 'array';
  fields: DataFieldInfo[];
} {
  const { rows, detected } = resolveRows(raw, config.shape ?? 'auto', config.path ?? '');
  return { rows, detected, fields: collectFields(rows) };
}

/**
 * 生成注入用的 pageData：把字段值摊平成 {{key}} 可解析的映射。
 * 单条：取该条；列表：取 itemIndex 那条（默认 0）作为编辑态预览。
 * 正式渲染由后端用同一份 FieldBinding 对每条数据项填充，与这里的 itemIndex 无关。
 */
export function dataToPageData(
  rows: Record<string, unknown>[],
  binding?: FieldBinding,
): Record<string, unknown> {
  if (!rows.length) return {};
  const index = binding?.itemIndex ?? 0;
  return rows[Math.min(Math.max(index, 0), rows.length - 1)] ?? {};
}

/**
 * 收集一个数据源里所有字段、按 itemIndex 摊平的注入映射。
 * 一个组件可能绑了多个字段（都来自同一数据源），itemIndex 以第一个绑定为准，
 * 保证整段内容展示的是同一条数据，避免标题取第 0 条、封面取第 1 条这种错配。
 */
export function pageDataForBindings(
  rows: Record<string, unknown>[],
  bindings: Record<string, FieldBinding> = {},
): Record<string, unknown> {
  const first = Object.values(bindings)[0];
  return dataToPageData(rows, first);
}

/** 组件字段可接收的数据类型（按字段名 + schema 类型推断） */
function acceptedKindsForField(f: FieldSchema): DataFieldKind[] {
  const key = f.key.toLowerCase();
  if (/href|url|link/.test(key)) return ['link'];
  if (f.type === 'image' || /img|image|cover|thumb|photo|src/.test(key)) return ['image'];
  if (f.type === 'textarea' || /content|body|html|detail/.test(key)) return ['html', 'text'];
  if (f.type === 'number') return ['number'];
  return ['text', 'html'];
}

/**
 * 取组件的可绑定目标：优先用组件显式声明的 bindTargets；
 * 未声明时从 scope=content 的字段推断，保证内置组件与用户自定义组件都开箱可用。
 */
export function getBindTargets(def: ComponentDefinition | undefined): BindTarget[] {
  if (!def) return [];
  if (def.bindTargets) return def.bindTargets;
  const fields = def.propsSchema.groups.flatMap((g) => g.fields).filter((f) => f.scope === 'content');
  return fields.map((f) => ({
    field: f.key,
    label: f.label,
    accept: acceptedKindsForField(f),
  }));
}

/** 数据字段能否绑定到目标字段（类型匹配） */
export function canBind(field: DataFieldInfo, target: BindTarget): boolean {
  return target.accept.includes(field.kind);
}
