/**
 * 行内富文本工具 —— inspage 只支持这些行内格式，全部用 Bootstrap text utilities 的
 * class 表达（见 https://v5.bootcss.com/docs/utilities/text/），格式一律 <span class="…"> 包裹：
 *   - 加粗 fw-bold / 常规 fw-normal
 *   - 斜体 fst-italic / 常规 fst-normal
 *   - 下划线 text-decoration-underline / 无 text-decoration-none
 *   - 删除线 text-decoration-line-through
 *   - 文字颜色 text-primary / text-secondary / … / text-white
 *   - 字号 inspage-fs-sm / md / lg（相对当前文本字号缩放）；兼容历史 fs-1 … fs-6
 *
 * 文本字段存「清洗后的 HTML 片段」，纯文本同样合法（向后兼容）。
 * sanitizeRichHTML 用白名单实现，不依赖 DOM，浏览器与 Node(SSR) 都能跑。
 *
 * 旧数据兼容：execCommand 时代的 <b>/<i>/<u>/<s>/<font color>/<span style="color">
 * 在清洗时归一成对应的 Bootstrap span class，保证升级后仍能正确显示。
 */

/** 允许出现的标签：只有 span（承载 class 格式）与 a（链接）、br。旧格式标签会归一成 span。 */
const ALLOWED_TAGS = new Set(['b', 'strong', 'i', 'em', 'u', 's', 'strike', 'a', 'br', 'span', 'font']);

/** Bootstrap 主题色 variant → 实色（仅用于归一旧的内联 color / font[color]） */
const THEME_VARIANT_HEX: Record<string, string> = {
  primary: '#0d6efd', secondary: '#6c757d', success: '#198754', info: '#0dcaf0',
  warning: '#ffc107', danger: '#dc3545', light: '#f8f9fa', dark: '#212529',
  body: '#212529', muted: '#6c757d', white: '#ffffff', black: '#000000',
};

/** 允许保留的 Bootstrap text-* class（富文本格式全集） */
const TEXT_CLASS_PATTERNS = [
  /^fw-(bold|bolder|semibold|normal|light|lighter|medium)$/,
  /^fst-(italic|normal)$/,
  /^text-decoration-(underline|line-through|none)$/,
  /^(inspage-fs-(sm|md|lg)|fs-[1-6])$/,
  /^text-(primary|secondary|success|info|warning|danger|light|dark|body|muted|white|black|reset)$/,
  /^text-(lowercase|uppercase|capitalize)$/,
  /^font-monospace$/,
];
function isSafeTextClass(c: string): boolean {
  return TEXT_CLASS_PATTERNS.some((re) => re.test(c));
}

/**
 * 颜色值 → 主题 variant。旧数据里的 foreColor 结果可能是 hex 或 rgb()，两种都识别。
 * 返回空串表示不是预设主题色。
 */
function colorToVariant(input: string): string {
  const c = input.trim().toLowerCase();
  for (const [v, hex] of Object.entries(THEME_VARIANT_HEX)) {
    if (hex.toLowerCase() === c) return v;
  }
  const m = c.match(/^rgb\(\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})\s*\)$/);
  if (m) {
    const hex = '#' + [m[1], m[2], m[3]]
      .map((n) => Math.min(255, Number(n)).toString(16).padStart(2, '0')).join('');
    for (const [v, h] of Object.entries(THEME_VARIANT_HEX)) {
      if (h.toLowerCase() === hex) return v;
    }
  }
  return '';
}

function escapeAttr(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

/** 旧语义标签 → 对应的 Bootstrap 格式 class */
const LEGACY_TAG_CLASS: Record<string, string> = {
  b: 'fw-bold',
  strong: 'fw-bold',
  i: 'fst-italic',
  em: 'fst-italic',
  u: 'text-decoration-underline',
  s: 'text-decoration-line-through',
  strike: 'text-decoration-line-through',
};

/**
 * 白名单清洗：危险标签连同内容一起丢弃；不允许的普通标签「解包」保留文字；
 * 旧格式标签（b/i/u/s/font）归一成 <span class="bootstrap text 类">。
 */
export function sanitizeRichHTML(input: unknown): string {
  let html = typeof input === 'string' ? input : String(input ?? '');
  if (!html) return '';

  // 危险块：整块丢弃
  html = html.replace(/<(script|style|iframe|object|embed|svg|math|link|meta|form)\b[^>]*>[\s\S]*?<\/\1\s*>/gi, '');
  html = html.replace(/<(script|style|iframe|object|embed|svg|math|link|meta|form)\b[^>]*\/?\s*>/gi, '');
  html = html.replace(/<!--[\s\S]*?-->/g, '');

  html = html.replace(/<\/?([a-z][a-z0-9]*)\b([^>]*)>/gi, (full, rawTag: string, attrs: string) => {
    const closing = /^<\//.test(full);
    const tag = rawTag.toLowerCase();
    if (!ALLOWED_TAGS.has(tag)) return ''; // 解包，保留内部文字
    if (closing) return tag === 'font' || LEGACY_TAG_CLASS[tag] ? '</span>' : `</${tag}>`;
    if (tag === 'br') return '<br>';

    if (tag === 'a') {
      const m = attrs.match(/href\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i);
      let href = (m ? m[1] ?? m[2] ?? m[3] ?? '' : '').trim();
      if (href && !/^(https?:\/\/|mailto:|\/|#|\.\/|\.\.\/)/i.test(href)) href = '#';
      return `<a href="${escapeAttr(href)}" target="_blank" rel="noopener noreferrer">`;
    }

    // 收集安全的 Bootstrap text class（可能已有多个）
    const classes: string[] = [];
    const cm2 = attrs.match(/class\s*=\s*(?:"([^"]*)"|'([^']*)')/i);
    if (cm2) {
      for (const c of (cm2[1] ?? cm2[2] ?? '').split(/\s+/)) {
        if (isSafeTextClass(c) && !classes.includes(c)) classes.push(c);
      }
    }

    // 旧语义标签归一
    const legacy = LEGACY_TAG_CLASS[tag];
    if (legacy && !classes.includes(legacy)) classes.push(legacy);

    // font[color] / span[style=color]：主题实色归一成 text-* 类；非主题色丢弃（不再输出内联 color）
    if (tag === 'font') {
      const cm = attrs.match(/color\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i);
      const c = (cm ? cm[1] ?? cm[2] ?? cm[3] ?? '' : '').trim();
      const variant = colorToVariant(c);
      if (variant && !classes.includes(`text-${variant}`)) classes.push(`text-${variant}`);
    }
    const sm = attrs.match(/style\s*=\s*(?:"([^"]*)"|'([^']*)')/i);
    if (sm) {
      const colorDecl = sm[1]?.match(/color\s*:\s*([^;]+)/i)?.[1]?.trim() ?? '';
      const variant = colorToVariant(colorDecl);
      if (variant && !classes.includes(`text-${variant}`)) classes.push(`text-${variant}`);
    }

    const cls = classes.length ? ` class="${escapeAttr(classes.join(' '))}"` : '';
    return `<span${cls}>`;
  });
  return html;
}

/** 富文本 → 纯文本（用于字段回退、摘要等） */
export function richTextToPlain(input: unknown): string {
  return sanitizeRichHTML(input)
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .trim();
}

/** 从选区节点向上找可编辑富文本宿主 */
export function findRichElement(node: Node | null): HTMLElement | null {
  let n: Node | null = node;
  while (n) {
    if (n.nodeType === 1 && (n as HTMLElement).dataset?.inspageRich === '1') return n as HTMLElement;
    n = n.parentNode;
  }
  return null;
}

/**
 * 当前获得焦点的富文本宿主。浮动工具栏操作 DOM 后，通过它显式提交
 * （读取真实 DOM 的 innerHTML → 清洗 → 写回字段）。
 */
export interface RichTarget {
  el: HTMLElement;
  commit: () => void;
}
let active: RichTarget | null = null;
/**
 * 按宿主元素登记的写回函数。浮动工具栏操作时点按钮可能令编辑区失焦，
 * onBlur 会清掉 active；此时仍能按元素拿到 commit，保证格式写回字段，
 * 避免"点那一下改了 DOM 但没保存、看起来没生效"。
 */
const commitByHost = new WeakMap<HTMLElement, () => void>();
export function registerRichTarget(el: HTMLElement, commit: () => void): void {
  commitByHost.set(el, commit);
}
export function getRichTargetFor(el: HTMLElement | null): RichTarget | null {
  if (!el) return null;
  const commit = commitByHost.get(el);
  return commit ? { el, commit } : null;
}
export function setRichTarget(target: RichTarget | null): void {
  active = target;
}
export function getRichTarget(): RichTarget | null {
  return active;
}
