import type React from 'react';

/**
 * inspage 样式分两层，职责清晰：
 *
 *  1) Bootstrap 类：容器宽度 .container*、内容宽度 w-*、对齐 text-*、背景色 text-bg-*。
 *     见 styleToClasses() / styleToBgClass()。
 *  2) 视觉样式（自定义 CSS 值，内联 style）：背景图、内外边距。
 *     见 styleToHostStyle()。
 *
 * 背景色用 Bootstrap 官方 text-bg-* 类（同时设置配套的前景/背景色，支持主题切换），
 * 不再自定义颜色、不走内联 style；背景图与边距仍走内联。
 * 背景与边距统一由 builder 应用在 .container 宿主层上，铺满容器、不漏边。
 * 组件 render 只负责内容结构 + 框架类。
 * 注：文字色留待"选中文本单独编辑"时实现，暂不进样式系统。
 */

const WIDTHS = ['auto', '25', '50', '75', '100'];
const ALIGNS = ['start', 'center', 'end'];

/** 间距值规范化：纯数字按 rem（对齐 Bootstrap spacer 的 rem 体系），其余 CSS 值原样 */
function spacingValue(v: unknown): string | undefined {
  if (typeof v === 'number') return `${v}rem`;
  if (typeof v === 'string' && v.trim()) {
    const s = v.trim();
    return /^-?\d+(?:\.\d+)?$/.test(s) ? `${s}rem` : s;
  }
  return undefined;
}

/**
 * 把间距组（水平/垂直两个维度）展开写入 CSS 属性。
 * 数据只有两维：{ x?, y? } —— x 展开为左右，y 展开为上下。
 */
function applySpacing(
  out: Record<string, string>,
  value: unknown,
  prefix: 'padding' | 'margin',
) {
  if (!value || typeof value !== 'object') return;
  const { x, y } = value as { x?: unknown; y?: unknown };
  const xVal = spacingValue(x);
  const yVal = spacingValue(y);
  if (xVal !== undefined) {
    out[`${prefix}Left`] = xVal;
    out[`${prefix}Right`] = xVal;
  }
  if (yVal !== undefined) {
    out[`${prefix}Top`] = yVal;
    out[`${prefix}Bottom`] = yVal;
  }
}

/** 框架类：内容宽度 w-* + 对齐 text-*。仅用于搭结构，不承载颜色/边距/背景。 */
export function styleToClasses(style: Record<string, unknown> = {}): string[] {
  const classes: string[] = [];
  if (typeof style.width === 'string' && WIDTHS.includes(style.width)) {
    classes.push(`w-${style.width}`);
  }
  if (typeof style.textAlign === 'string' && ALIGNS.includes(style.textAlign)) {
    classes.push(`text-${style.textAlign}`);
  }
  return classes;
}

/**
 * 背景色类：Bootstrap text-bg-*（配套前景/背景色，随主题切换）。
 * 值为主题 variant（primary/light/...），空值或非法值返回空串。
 * 注意：text-bg-* 同时设置 color 与 background-color，与 text-* 对齐类不冲突。
 */
export function styleToBgClass(style: Record<string, unknown> = {}): string {
  const v = style.backgroundColor;
  if (typeof v !== 'string' || !v.trim()) return '';
  const name = v.trim();
  if (!BG_VARIANTS.some((o) => o.value === name)) return '';
  return `text-bg-${name}`;
}

/**
 * 宿主样式：应用到 .container（builder 渲染），承载背景图与边距。
 * 背景色已改走 text-bg-* 类（见 styleToBgClass），不再在这里内联。
 * 背景铺满整个容器（含其 padding 区），因此不会漏边。
 */
export function styleToHostStyle(style: Record<string, unknown> = {}): React.CSSProperties {
  const out: Record<string, string> = {};
  if (typeof style.bgImage === 'string' && style.bgImage.trim()) {
    out.backgroundImage = `url("${style.bgImage.trim()}")`;
    // 填充方式 / 位置 / 重复由预设按钮控制，三者配套：
    // 默认 cover（铺满裁切，大图背景最好看）；切到 auto 后配合 repeat 做平铺纹理。
    out.backgroundSize = typeof style.bgSize === 'string' && style.bgSize.trim()
      ? style.bgSize.trim() : 'cover';
    out.backgroundPosition = typeof style.bgPosition === 'string' && style.bgPosition.trim()
      ? style.bgPosition.trim() : 'center';
    out.backgroundRepeat = typeof style.bgRepeat === 'string' && style.bgRepeat.trim()
      ? style.bgRepeat.trim() : 'no-repeat';
  }
  applySpacing(out, style.padding, 'padding');
  applySpacing(out, style.margin, 'margin');
  return out as React.CSSProperties;
}

/**
 * Bootstrap 5.3 主题色 CSS 变量预设，供颜色控件的预设色块使用。
 * 值存 var(--bs-xxx)，跟随 Bootstrap 主题自动切换 light/dark 下的实际色值。
 */
export const BOOTSTRAP_COLOR_VARS = [
  { label: '主色', value: 'var(--bs-primary)' },
  { label: '次要色', value: 'var(--bs-secondary)' },
  { label: '成功色', value: 'var(--bs-success)' },
  { label: '信息色', value: 'var(--bs-info)' },
  { label: '警告色', value: 'var(--bs-warning)' },
  { label: '危险色', value: 'var(--bs-danger)' },
  { label: '浅色', value: 'var(--bs-light)' },
  { label: '深色', value: 'var(--bs-dark)' },
  { label: '白色', value: 'var(--bs-white)' },
  { label: '黑色', value: 'var(--bs-black)' },
];

/**
 * Bootstrap 背景主题色预设：值为 text-bg-* 的 variant，用 --bs-* 变量做色块预览。
 * 供 baseStyleSchemaGroups 的 bg-variant 字段与面板控件共用。
 */
export const BG_VARIANTS = [
  { label: '主色', value: 'primary', color: 'var(--bs-primary)' },
  { label: '次要', value: 'secondary', color: 'var(--bs-secondary)' },
  { label: '成功', value: 'success', color: 'var(--bs-success)' },
  { label: '信息', value: 'info', color: 'var(--bs-info)' },
  { label: '警告', value: 'warning', color: 'var(--bs-warning)' },
  { label: '危险', value: 'danger', color: 'var(--bs-danger)' },
  { label: '浅色', value: 'light', color: 'var(--bs-light)' },
  { label: '深色', value: 'dark', color: 'var(--bs-dark)' },
];

/**
 * 可复用的 style schema 字段组（值为自定义 CSS 值，控件填写后走内联 style）。
 * 组件作者按需取用；宽度/对齐属框架，仍由组件自己声明 segmented。
 */
export function baseStyleSchemaGroups() {
  return [
    {
      title: '间距',
      fields: [
        { key: 'padding', label: '内边距', type: 'spacing', default: { x: '', y: '5' } },
        { key: 'margin', label: '外边距', type: 'spacing', default: { x: '', y: '' } },
      ],
    },
    {
      title: '背景',
      fields: [
        {
          key: 'backgroundColor',
          label: '背景颜色',
          type: 'bg-variant',
          options: BG_VARIANTS,
          default: '',
        },
        { key: 'bgImage', label: '背景图片地址', type: 'image', default: '' },
        {
          key: 'bgSize',
          label: '填充方式',
          type: 'segmented',
          options: [
            { label: '铺满', value: 'cover' },
            { label: '适应', value: 'contain' },
            { label: '拉伸', value: '100% 100%' },
            { label: '原始', value: 'auto' },
          ],
          default: 'cover',
        },
        {
          key: 'bgPosition',
          label: '背景位置',
          type: 'position-grid',
          options: [
            { label: '左上', value: 'left top' },
            { label: '上', value: 'center top' },
            { label: '右上', value: 'right top' },
            { label: '左', value: 'left center' },
            { label: '中', value: 'center' },
            { label: '右', value: 'right center' },
            { label: '左下', value: 'left bottom' },
            { label: '下', value: 'center bottom' },
            { label: '右下', value: 'right bottom' },
          ],
          default: 'center',
        },
        {
          key: 'bgRepeat',
          label: '背景重复',
          type: 'segmented',
          options: [
            { label: '不重复', value: 'no-repeat' },
            { label: '平铺', value: 'repeat' },
            { label: '横向', value: 'repeat-x' },
            { label: '纵向', value: 'repeat-y' },
          ],
          default: 'no-repeat',
        },
      ],
    },
  ] as any;
}

/** 合并 className（组件自身类 + 框架 utility 类） */
export function mergeClasses(...parts: Array<string | undefined | false>): string {
  return parts.filter(Boolean).join(' ').trim();
}
