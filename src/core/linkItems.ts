/**
 * 扁平导航链接字段的读写助手。
 *
 * 组件 props 仍使用 `nav1Text` / `nav1Href` 这种扁平 key（兼容既有 JSON 与字段绑定），
 * 但编辑器把同一前缀的字段当成一个可增删的列表来呈现：加号追加最大序号+1，
 * 删除则移除对应的一对 key。渲染侧按序号读出链接数组。
 */

export interface IndexedLinkItem {
  /** props key 里的序号，如 nav3Text → 3 */
  index: number;
  text: string;
  href: string;
}

/** 从 props 中收集 `${prefix}${n}Text` / `${prefix}${n}Href` 成对字段 */
export function collectLinkItems(
  values: Record<string, unknown>,
  prefix: string,
): IndexedLinkItem[] {
  const textSuffix = 'Text';
  const indices = new Set<number>();
  for (const key of Object.keys(values ?? {})) {
    if (!key.startsWith(prefix) || !key.endsWith(textSuffix)) continue;
    const middle = key.slice(prefix.length, -textSuffix.length);
    if (!/^\d+$/.test(middle)) continue;
    const n = Number(middle);
    if (n > 0) indices.add(n);
  }
  return Array.from(indices)
    .sort((a, b) => a - b)
    .map((index) => ({
      index,
      text: String(values[`${prefix}${index}Text`] ?? ''),
      href: String(values[`${prefix}${index}Href`] ?? ''),
    }));
}

/** 下一个可用的链接序号（现有最大序号 + 1） */
export function nextLinkIndex(values: Record<string, unknown>, prefix: string): number {
  return collectLinkItems(values, prefix).reduce((max, item) => Math.max(max, item.index), 0) + 1;
}
